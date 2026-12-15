import os
import asyncio
import json
import subprocess
import gc
import math
from pathlib import Path
from typing import List, Literal, Optional, Dict, Any
import numpy as np
from scipy import signal
import soundfile as sf
from fastapi import FastAPI, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from faster_whisper import WhisperModel
from google import genai
from google.genai import types
from openai import OpenAI

app = FastAPI(title="InstaBox Smart Auto-Clipper & Multi-POV Studio")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

WORKSPACE = Path("/data/autoclipper/workspace")
BGM_DIR = Path("/data/autoclipper/bgm")
REMOTION_DIR = Path("/data/autoclipper/remotion")
WORKSPACE.mkdir(parents=True, exist_ok=True)
BGM_DIR.mkdir(parents=True, exist_ok=True)

app.mount("/files", StaticFiles(directory=str(WORKSPACE)), name="files")
JOBS: Dict[str, Dict[str, Any]] = {}

app.mount("/bgm", StaticFiles(directory=str(BGM_DIR)), name="bgm")


class AnalyzeRequest(BaseModel):
    urls: List[str]
    job_id: Optional[str] = None
    llm_provider: Literal["gemini", "groq", "openrouter"] = "gemini"
    api_key: str
    model_name: Optional[str] = None
    max_clips: int = 5
    category: str = "gaming"
    start_range_sec: Optional[float] = None
    end_range_sec: Optional[float] = None
    silence_threshold_sec: float = 0.6


class PreviewRequest(BaseModel):
    job_id: str
    urls: List[str]
    offsets: List[float]
    start_sec: float
    end_sec: float


class RenderRequest(BaseModel):
    job_id: str
    urls: List[str]
    offsets: List[float]
    start_sec: float
    end_sec: float
    aspect_ratio: Literal["9:16", "16:9"] = "9:16"
    words: List[Dict[str, Any]]
    cuts: List[Dict[str, Any]]
    layout: Dict[str, Any]
    hook: Dict[str, Any]
    subtitle_style: Dict[str, Any]
    audio_mix: Dict[str, Any]


def download_audio(url: str, out_path: Path):
    if out_path.exists():
        return
    subprocess.run([
        "yt-dlp", "-f", "bestaudio[ext=m4a]/bestaudio",
        "--no-playlist", "-o", str(out_path), url
    ], check=True)


def get_audio_duration(audio_path: Path) -> float:
    res = subprocess.run([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", str(audio_path)
    ], capture_output=True, text=True, check=True)
    return float(res.stdout.strip())


def extract_wav_segment(src_audio: Path, dst_wav: Path, start: float, duration: float, sr: int = 8000):
    subprocess.run([
        "ffmpeg", "-y", "-ss", str(max(0.0, start)), "-t", str(duration),
        "-i", str(src_audio), "-ac", "1", "-ar", str(sr),
        "-vn", str(dst_wav)
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)


def compute_audio_offset(ref_audio: Path, target_audio: Path, job_dir: Path, idx: int) -> float:
    ref_dur = get_audio_duration(ref_audio)
    tgt_dur = get_audio_duration(target_audio)

    sample_start_ref = min(ref_dur * 0.25, max(0.0, ref_dur - 240.0))
    sample_len = min(240.0, ref_dur - sample_start_ref)

    search_start_tgt = max(0.0, sample_start_ref - 600.0)
    search_len = min(tgt_dur - search_start_tgt, sample_len + 1200.0)

    if sample_len < 15 or search_len < 15:
        return 0.0

    ref_wav = job_dir / f"sync_ref_{idx}.wav"
    tgt_wav = job_dir / f"sync_tgt_{idx}.wav"

    extract_wav_segment(ref_audio, ref_wav, sample_start_ref, sample_len, sr=4000)
    extract_wav_segment(target_audio, tgt_wav, search_start_tgt, search_len, sr=4000)

    y_ref, sr = sf.read(str(ref_wav))
    y_tgt, _ = sf.read(str(tgt_wav))

    y_ref = (y_ref - np.mean(y_ref)) / (np.std(y_ref) + 1e-8)
    y_tgt = (y_tgt - np.mean(y_tgt)) / (np.std(y_tgt) + 1e-8)

    corr = signal.correlate(y_tgt, y_ref, mode="valid", method="fft")
    best_lag_samples = int(np.argmax(corr))
    matched_tgt_time = search_start_tgt + (best_lag_samples / sr)
    offset = round(matched_tgt_time - sample_start_ref, 3)

    ref_wav.unlink(missing_ok=True)
    tgt_wav.unlink(missing_ok=True)
    del y_ref, y_tgt, corr
    gc.collect()
    return offset


def transcribe_unlimited_audio(audio_path: Path, job_dir: Path, start_range: Optional[float], end_range: Optional[float]):
    total_dur = get_audio_duration(audio_path)
    scan_start = max(0.0, start_range or 0.0)
    scan_end = min(total_dur, end_range or total_dur)

    chunk_size = 900.0  # 15 menit per chunk agar RAM 8GB InstaBox selalu lega
    model = WhisperModel("small", device="cpu", compute_type="int8")

    all_words = []
    transcript_chunks = []

    curr = scan_start
    chunk_idx = 0
    while curr < scan_end:
        dur = min(chunk_size, scan_end - curr)
        chunk_wav = job_dir / f"chunk_{chunk_idx}.wav"
        extract_wav_segment(audio_path, chunk_wav, curr, dur, sr=16000)

        segments, _ = model.transcribe(sf.read(str(chunk_wav), dtype="float32")[0], word_timestamps=True)
        lines = []
        for seg in segments:
            abs_start = round(curr + seg.start, 2)
            abs_end = round(curr + seg.end, 2)
            lines.append(f"[{abs_start:.2f} - {abs_end:.2f}] {seg.text.strip()}")
            if seg.words:
                for w in seg.words:
                    all_words.append({
                        "id": f"w_{len(all_words)}",
                        "word": w.word.strip(),
                        "start": round(curr + w.start, 2),
                        "end": round(curr + w.end, 2),
                        "highlight": False
                    })

        transcript_chunks.append({
            "start": curr,
            "end": curr + dur,
            "text": "\n".join(lines)
        })

        chunk_wav.unlink(missing_ok=True)
        curr += chunk_size
        chunk_idx += 1
        gc.collect()

    del model
    gc.collect()
    return transcript_chunks, all_words


def generate_smart_cuts(
    audio_paths: List[Path],
    offsets: List[float],
    clip_start: float,
    clip_end: float,
    job_dir: Path,
    silence_thresh_sec: float = 0.6
) -> List[Dict[str, Any]]:
    dur = clip_end - clip_start
    step = 0.1
    num_steps = max(1, int(dur / step))
    energies = []

    for idx, apath in enumerate(audio_paths):
        seg_wav = job_dir / f"cut_ana_{idx}.wav"
        extract_wav_segment(apath, seg_wav, clip_start + offsets[idx], dur, sr=8000)
        y, sr = sf.read(str(seg_wav))
        seg_wav.unlink(missing_ok=True)

        samples_per_step = int(sr * step)
        pov_energy = []
        for s in range(num_steps):
            slice_y = y[s * samples_per_step : (s + 1) * samples_per_step]
            rms = float(np.sqrt(np.mean(slice_y ** 2))) if len(slice_y) > 0 else 0.0
            pov_energy.append(rms)
        energies.append(pov_energy)

    energies_arr = np.array(energies)
    max_per_step = np.max(energies_arr, axis=0)
    noise_floor = np.percentile(max_per_step, 15) * 1.4 + 0.005

    is_active = max_per_step > noise_floor
    min_silence_steps = int(silence_thresh_sec / step)

    i = 0
    while i < num_steps:
        if not is_active[i]:
            j = i
            while j < num_steps and not is_active[j]:
                j += 1
            if (j - i) < min_silence_steps:
                is_active[i:j] = True
            i = j
        else:
            i += 1

    cuts = []
    min_hold_steps = int(2.0 / step)
    i = 0
    while i < num_steps:
        if is_active[i]:
            seg_s = i
            while i < num_steps and is_active[i]:
                i += 1
            seg_e = i

            sub_s = seg_s
            curr_pov = int(np.argmax(np.mean(energies_arr[:, sub_s:min(seg_e, sub_s + min_hold_steps)], axis=1)))
            k = sub_s + min_hold_steps
            while k < seg_e:
                window_pov = int(np.argmax(np.mean(energies_arr[:, k:min(seg_e, k + min_hold_steps)], axis=1)))
                if window_pov != curr_pov and (seg_e - k) >= min_hold_steps:
                    cuts.append({
                        "id": f"cut_{len(cuts)}",
                        "start": round(sub_s * step, 2),
                        "end": round(k * step, 2),
                        "activePov": curr_pov,
                        "speed": 1.0,
                        "zoomPunch": False
                    })
                    sub_s = k
                    curr_pov = window_pov
                    k += min_hold_steps
                else:
                    k += 1

            cuts.append({
                "id": f"cut_{len(cuts)}",
                "start": round(sub_s * step, 2),
                "end": round(seg_e * step, 2),
                "activePov": curr_pov,
                "speed": 1.0,
                "zoomPunch": False
            })
        else:
            i += 1

    if not cuts:
        cuts = [{
            "id": "cut_0",
            "start": 0.0,
            "end": round(dur, 2),
            "activePov": 0,
            "speed": 1.0,
            "zoomPunch": False
        }]

    return cuts


def detect_viral_moments(
    transcript_chunks: list,
    provider: str,
    api_key: str,
    model_name: Optional[str],
    max_clips: int,
    category: str
):
    class ClipItem(BaseModel):
        title: str
        hook_text: str
        hook_reason: str
        start_sec: float
        end_sec: float
        viral_score: int
        hashtags: List[str]

    class ClipBatch(BaseModel):
        clips: List[ClipItem]

    windows = []
    buf = ""
    for ch in transcript_chunks:
        if len(buf) + len(ch["text"]) > 28000 and buf:
            windows.append(buf)
            buf = ch["text"]
        else:
            buf += "\n" + ch["text"]
    if buf:
        windows.append(buf)

    all_candidates = []
    per_window = max(2, math.ceil(max_clips / max(1, len(windows))))

    for win_text in windows:
        prompt = f"""
        Kamu adalah sutradara & editor klip viral kategori {category}.
        Pilih {per_window} momen paling seru, lucu, menegangkan, atau ber-hook kuat dari transkrip berikut.
        Durasi tiap klip wajib antara 20 sampai 65 detik.
        Buatkan juga 'hook_text' singkat (maksimal 6 kata) yang memancing rasa penasaran penonton.

        Transkrip:
        {win_text}
        """

        if provider == "gemini":
            client = genai.Client(api_key=api_key)
            chosen_model = model_name or "gemini-2.5-flash"
            res = client.models.generate_content(
                model=chosen_model,
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=ClipBatch,
                    temperature=0.4,
                ),
            )
            all_candidates.extend(json.loads(res.text).get("clips", []))
        else:
            base_url = "https://api.groq.com/openai/v1" if provider == "groq" else "https://openrouter.ai/api/v1"
            default_mod = "llama-3.3-70b-versatile" if provider == "groq" else "deepseek/deepseek-chat-v3-0324:free"
            client = OpenAI(base_url=base_url, api_key=api_key)
            sys_msg = (
                "Keluarkan HANYA JSON valid: "
                '{"clips": [{"title": "...", "hook_text": "...", "hook_reason": "...", '
                '"start_sec": 12.0, "end_sec": 48.5, "viral_score": 92, "hashtags": ["#gaming"]}]}'
            )
            res = client.chat.completions.create(
                model=model_name or default_mod,
                response_format={"type": "json_object"},
                messages=[
                    {"role": "system", "content": sys_msg},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.3
            )
            all_candidates.extend(json.loads(res.choices[0].message.content).get("clips", []))

    all_candidates.sort(key=lambda x: x.get("viral_score", 0), reverse=True)
    return all_candidates[:max_clips]



@app.post("/api/upload-source")
async def upload_source(
    job_id: str = Form(...),
    filename: str = Form(...),
    file: UploadFile = File(...),
):
    safe_name = Path(filename).name
    job_dir = WORKSPACE / job_id
    job_dir.mkdir(parents=True, exist_ok=True)
    dest = job_dir / safe_name
    with open(dest, "wb") as f:
        while chunk := await file.read(1024 * 1024):
            f.write(chunk)
    return {"status": "ok", "path": str(dest)}


def _run_analyze_sync(job_id: str, req: AnalyzeRequest) -> Dict[str, Any]:
    job_dir = WORKSPACE / job_id
    job_dir.mkdir(parents=True, exist_ok=True)

    JOBS[job_id]["progress"] = "Menyiapkan audio..."
    audio_paths = []
    for idx, url in enumerate(req.urls[:3]):
        apath = job_dir / f"audio_pov_{idx}.m4a"
        download_audio(url, apath)
        audio_paths.append(apath)

    offsets = [0.0]
    if len(audio_paths) > 1:
        JOBS[job_id]["progress"] = "Menyelaraskan audio Multi-POV..."
        for idx in range(1, len(audio_paths)):
            off = compute_audio_offset(audio_paths[0], audio_paths[idx], job_dir, idx)
            offsets.append(off)

    JOBS[job_id]["progress"] = "Mentranskripsi audio dengan Whisper (sedang memproses)..."
    chunks, all_words = transcribe_unlimited_audio(
        audio_paths[0], job_dir, req.start_range_sec, req.end_range_sec
    )

    JOBS[job_id]["progress"] = "Mendeteksi momen viral dengan AI LLM..."
    clips = detect_viral_moments(
        chunks, req.llm_provider, req.api_key, req.model_name, req.max_clips, req.category
    )

    JOBS[job_id]["progress"] = "Menyusun Smart Auto-Cut & subtitle per-kata..."
    for idx, clip in enumerate(clips):
        c_start = clip["start_sec"]
        c_end = clip["end_sec"]
        clip["id"] = f"clip_{idx}"
        clip["words"] = [
            {
                "id": w["id"],
                "word": w["word"],
                "start": round(w["start"] - c_start, 2),
                "end": round(w["end"] - c_start, 2),
                "highlight": False
            }
            for w in all_words
            if w["start"] >= c_start and w["end"] <= c_end
        ]
        clip["cuts"] = generate_smart_cuts(
            audio_paths, offsets, c_start, c_end, job_dir, req.silence_threshold_sec
        )

    return {
        "job_id": job_id,
        "offsets": offsets,
        "pov_count": len(audio_paths),
        "clips": clips
    }


async def _background_analyze(job_id: str, req: AnalyzeRequest):
    try:
        res = await asyncio.to_thread(_run_analyze_sync, job_id, req)
        JOBS[job_id] = {"status": "done", "progress": "Selesai!", "result": res}
    except Exception as e:
        import traceback
        traceback.print_exc()
        JOBS[job_id] = {"status": "error", "progress": "Gagal", "error": str(e)}


@app.post("/api/analyze-start")
async def analyze_start(req: AnalyzeRequest):
    if not req.urls:
        raise HTTPException(status_code=400, detail="Masukkan minimal 1 URL YouTube.")
    if not req.api_key:
        raise HTTPException(status_code=400, detail="API Key LLM wajib diisi.")
    job_id = req.job_id or str(abs(hash("_".join(req.urls))))[:12]
    JOBS[job_id] = {"status": "running", "progress": "Memulai analisis di InstaBox..."}
    asyncio.create_task(_background_analyze(job_id, req))
    return {"job_id": job_id, "status": "running"}


@app.get("/api/analyze-status/{job_id}")
async def analyze_status(job_id: str):
    return JOBS.get(job_id, {"status": "error", "error": "Job tidak ditemukan (mungkin server baru restart)."})


@app.post("/api/analyze")
async def analyze_videos(req: AnalyzeRequest):
    if not req.urls:
        raise HTTPException(status_code=400, detail="Masukkan minimal 1 URL YouTube.")
    if not req.api_key:
        raise HTTPException(status_code=400, detail="API Key LLM wajib diisi.")

    job_id = req.job_id or str(abs(hash("_".join(req.urls))))[:12]
    job_dir = WORKSPACE / job_id
    job_dir.mkdir(parents=True, exist_ok=True)

    audio_paths = []
    for idx, url in enumerate(req.urls[:3]):
        apath = job_dir / f"audio_pov_{idx}.m4a"
        download_audio(url, apath)
        audio_paths.append(apath)

    offsets = [0.0]
    for idx in range(1, len(audio_paths)):
        off = compute_audio_offset(audio_paths[0], audio_paths[idx], job_dir, idx)
        offsets.append(off)

    chunks, all_words = transcribe_unlimited_audio(
        audio_paths[0], job_dir, req.start_range_sec, req.end_range_sec
    )

    clips = detect_viral_moments(
        chunks, req.llm_provider, req.api_key, req.model_name, req.max_clips, req.category
    )

    for idx, clip in enumerate(clips):
        c_start = clip["start_sec"]
        c_end = clip["end_sec"]
        clip["id"] = f"clip_{idx}"
        clip["words"] = [
            {
                "id": w["id"],
                "word": w["word"],
                "start": round(w["start"] - c_start, 2),
                "end": round(w["end"] - c_start, 2),
                "highlight": False
            }
            for w in all_words
            if w["start"] >= c_start and w["end"] <= c_end
        ]
        clip["cuts"] = generate_smart_cuts(
            audio_paths, offsets, c_start, c_end, job_dir, req.silence_threshold_sec
        )

    return {
        "job_id": job_id,
        "offsets": offsets,
        "pov_count": len(audio_paths),
        "clips": clips
    }


@app.post("/api/prepare-preview")
async def prepare_preview(req: PreviewRequest):
    job_dir = WORKSPACE / req.job_id
    job_dir.mkdir(parents=True, exist_ok=True)
    preview_urls = []

    for idx, url in enumerate(req.urls[:3]):
        pov_start = max(0.0, req.start_sec + req.offsets[idx])
        pov_end = max(pov_start + 1.0, req.end_sec + req.offsets[idx])
        out_mp4 = job_dir / f"prev_{int(req.start_sec)}_pov{idx}.mp4"

        if not out_mp4.exists():
            subprocess.run([
                "yt-dlp", "-f", "bestvideo[height<=720][ext=mp4]+bestaudio[ext=m4a]/best[height<=720][ext=mp4]",
                "--download-sections", f"*{pov_start}-{pov_end}",
                "--force-keyframes-at-cuts",
                "-o", str(out_mp4), url
            ], check=True)

        preview_urls.append(f"/files/{req.job_id}/{out_mp4.name}")

    return {"preview_urls": preview_urls}


@app.post("/api/upload-bgm")
async def upload_bgm(file: UploadFile = File(...)):
    dest = BGM_DIR / file.filename
    with open(dest, "wb") as f:
        f.write(await file.read())
    return {"bgm_url": f"/bgm/{file.filename}", "filename": file.filename}


@app.post("/api/render")
async def render_final(req: RenderRequest):
    job_dir = WORKSPACE / req.job_id
    job_dir.mkdir(parents=True, exist_ok=True)
    remotion_public = REMOTION_DIR / "public"
    remotion_public.mkdir(parents=True, exist_ok=True)

    video_files = []
    for idx, url in enumerate(req.urls[:3]):
        pov_start = max(0.0, req.start_sec + req.offsets[idx])
        pov_end = max(pov_start + 1.0, req.end_sec + req.offsets[idx])
        hq_mp4 = job_dir / f"hq_{int(req.start_sec)}_pov{idx}.mp4"

        if not hq_mp4.exists():
            subprocess.run([
                "yt-dlp", "-f", "bestvideo[height<=1080][ext=mp4]+bestaudio[ext=m4a]/best[height<=1080][ext=mp4]",
                "--download-sections", f"*{pov_start}-{pov_end}",
                "--force-keyframes-at-cuts",
                "-o", str(hq_mp4), url
            ], check=True)

        pub_target = remotion_public / hq_mp4.name
        subprocess.run(["cp", str(hq_mp4), str(pub_target)], check=True)
        video_files.append(hq_mp4.name)

    bgm_file_name = ""
    if req.audio_mix.get("bgmFile"):
        bgm_src = BGM_DIR / req.audio_mix["bgmFile"]
        if bgm_src.exists():
            subprocess.run(["cp", str(bgm_src), str(remotion_public / bgm_src.name)], check=True)
            bgm_file_name = bgm_src.name

    total_active_sec = sum(max(0.1, (c["end"] - c["start"]) / c.get("speed", 1.0)) for c in req.cuts)
    comp_id = "AutoClipVertical" if req.aspect_ratio == "9:16" else "AutoClipLandscape"

    props_file = job_dir / f"render_props_{int(req.start_sec)}.json"
    final_out = job_dir / f"final_{req.aspect_ratio.replace(':', 'x')}_{int(req.start_sec)}.mp4"

    props_data = {
        "videoSources": video_files,
        "durationInFrames": max(30, int(total_active_sec * 30)),
        "words": req.words,
        "cuts": req.cuts,
        "layout": req.layout,
        "hook": req.hook,
        "subtitleStyle": req.subtitle_style,
        "audioMix": {**req.audio_mix, "bgmFile": bgm_file_name}
    }
    props_file.write_text(json.dumps(props_data))

    subprocess.run([
        "npx", "remotion", "render", "src/index.ts", comp_id,
        str(final_out),
        f"--props={props_file}",
        "--concurrency=2"
    ], cwd=str(REMOTION_DIR), check=True)

    for vf in video_files:
        (remotion_public / vf).unlink(missing_ok=True)
    if bgm_file_name:
        (remotion_public / bgm_file_name).unlink(missing_ok=True)

    return {"download_url": f"/files/{req.job_id}/{final_out.name}"}
