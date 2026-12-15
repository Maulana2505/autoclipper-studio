import React, { useState, useMemo, useRef } from "react";
import { Player } from "@remotion/player";
import {
  Scissors,
  Sparkles,
  Layers,
  Type,
  MessageSquareText,
  Volume2,
  Download,
  Copy,
  Check,
  Plus,
  Trash2,
  Monitor,
  Smartphone,
  Wand2,
  RefreshCw,
} from "lucide-react";
import { AutoClipComposition } from "./remotion/AutoClipComposition";
import {
  AudioMixConfig,
  CutSegment,
  HookConfig,
  LayoutConfig,
  SubtitleStyleConfig,
  WordItem,
} from "./types/editor";

interface ClipCandidate {
  id: string;
  title: string;
  hook_text: string;
  hook_reason: string;
  start_sec: number;
  end_sec: number;
  viral_score: number;
  hashtags: string[];
  words: WordItem[];
  cuts: CutSegment[];
}

const makePresetLayout = (
  preset: LayoutConfig["preset"],
  ratio: "9:16" | "16:9",
  povCount: number
): LayoutConfig => {
  if (ratio === "16:9") {
    if (preset === "side-by-side" && povCount >= 2) {
      return {
        preset,
        blurBackground: false,
        layers: [
          { visible: true, x: -25, y: 0, widthPct: 49.5, heightPct: 90, scale: 1.1, innerPanX: 0, innerPanY: 0, borderRadius: 12, borderWidth: 2, borderColor: "#facc15", zIndex: 10 },
          { visible: true, x: 25, y: 0, widthPct: 49.5, heightPct: 90, scale: 1.1, innerPanX: 0, innerPanY: 0, borderRadius: 12, borderWidth: 2, borderColor: "#38bdf8", zIndex: 10 },
          { visible: false, x: 0, y: 0, widthPct: 30, heightPct: 30, scale: 1, innerPanX: 0, innerPanY: 0, borderRadius: 12, borderWidth: 0, borderColor: "#fff", zIndex: 5 },
        ],
      };
    }
    if (preset === "pip-corner" && povCount >= 2) {
      return {
        preset,
        blurBackground: false,
        layers: [
          { visible: true, x: 0, y: 0, widthPct: 100, heightPct: 100, scale: 1, innerPanX: 0, innerPanY: 0, borderRadius: 0, borderWidth: 0, borderColor: "#fff", zIndex: 5 },
          { visible: true, x: 33, y: -30, widthPct: 28, heightPct: 30, scale: 1.5, innerPanX: -20, innerPanY: -10, borderRadius: 16, borderWidth: 3, borderColor: "#facc15", zIndex: 20 },
          { visible: false, x: 0, y: 0, widthPct: 30, heightPct: 30, scale: 1, innerPanX: 0, innerPanY: 0, borderRadius: 12, borderWidth: 0, borderColor: "#fff", zIndex: 5 },
        ],
      };
    }
    return {
      preset: preset === "auto-switch" ? "auto-switch" : "single-crop",
      blurBackground: false,
      layers: [
        { visible: true, x: 0, y: 0, widthPct: 100, heightPct: 100, scale: 1, innerPanX: 0, innerPanY: 0, borderRadius: 0, borderWidth: 0, borderColor: "#fff", zIndex: 10 },
        { visible: true, x: 0, y: 0, widthPct: 100, heightPct: 100, scale: 1, innerPanX: 0, innerPanY: 0, borderRadius: 0, borderWidth: 0, borderColor: "#fff", zIndex: 10 },
        { visible: true, x: 0, y: 0, widthPct: 100, heightPct: 100, scale: 1, innerPanX: 0, innerPanY: 0, borderRadius: 0, borderWidth: 0, borderColor: "#fff", zIndex: 10 },
      ],
    };
  }

  // 9:16 Vertical Presets
  if (preset === "split-vertical" && povCount >= 2) {
    return {
      preset,
      blurBackground: false,
      layers: [
        { visible: true, x: 0, y: -25, widthPct: 100, heightPct: 49.5, scale: 1.25, innerPanX: 0, innerPanY: 0, borderRadius: 0, borderWidth: 0, borderColor: "#fff", zIndex: 10 },
        { visible: true, x: 0, y: 25, widthPct: 100, heightPct: 49.5, scale: 1.25, innerPanX: 0, innerPanY: 0, borderRadius: 0, borderWidth: 0, borderColor: "#fff", zIndex: 10 },
        { visible: false, x: 0, y: 0, widthPct: 40, heightPct: 25, scale: 1, innerPanX: 0, innerPanY: 0, borderRadius: 12, borderWidth: 0, borderColor: "#fff", zIndex: 5 },
      ],
    };
  }
  if (preset === "pip-corner" && povCount >= 2) {
    return {
      preset,
      blurBackground: true,
      layers: [
        { visible: true, x: 0, y: 8, widthPct: 100, heightPct: 52, scale: 1, innerPanX: 0, innerPanY: 0, borderRadius: 12, borderWidth: 0, borderColor: "#fff", zIndex: 10 },
        { visible: true, x: 26, y: -28, widthPct: 38, heightPct: 20, scale: 1.6, innerPanX: -20, innerPanY: -10, borderRadius: 16, borderWidth: 3, borderColor: "#facc15", zIndex: 20 },
        { visible: false, x: 0, y: 0, widthPct: 40, heightPct: 25, scale: 1, innerPanX: 0, innerPanY: 0, borderRadius: 12, borderWidth: 0, borderColor: "#fff", zIndex: 5 },
      ],
    };
  }
  if (preset === "single-crop" || preset === "auto-switch") {
    return {
      preset,
      blurBackground: false,
      layers: [
        { visible: true, x: 0, y: 0, widthPct: 100, heightPct: 100, scale: 1.75, innerPanX: 0, innerPanY: 0, borderRadius: 0, borderWidth: 0, borderColor: "#fff", zIndex: 10 },
        { visible: true, x: 0, y: 0, widthPct: 100, heightPct: 100, scale: 1.75, innerPanX: 0, innerPanY: 0, borderRadius: 0, borderWidth: 0, borderColor: "#fff", zIndex: 10 },
        { visible: true, x: 0, y: 0, widthPct: 100, heightPct: 100, scale: 1.75, innerPanX: 0, innerPanY: 0, borderRadius: 0, borderWidth: 0, borderColor: "#fff", zIndex: 10 },
      ],
    };
  }
  return {
    preset: "blur-fit",
    blurBackground: true,
    layers: [
      { visible: true, x: 0, y: 0, widthPct: 100, heightPct: 54, scale: 1, innerPanX: 0, innerPanY: 0, borderRadius: 0, borderWidth: 0, borderColor: "#fff", zIndex: 10 },
      { visible: false, x: 0, y: 0, widthPct: 50, heightPct: 30, scale: 1, innerPanX: 0, innerPanY: 0, borderRadius: 12, borderWidth: 0, borderColor: "#fff", zIndex: 5 },
      { visible: false, x: 0, y: 0, widthPct: 50, heightPct: 30, scale: 1, innerPanX: 0, innerPanY: 0, borderRadius: 12, borderWidth: 0, borderColor: "#fff", zIndex: 5 },
    ],
  };
};

export default function App() {
  // Backend Connection & Input State
  const [backendUrl, setBackendUrl] = useState("http://localhost:8000");
  const [urls, setUrls] = useState<string[]>([""]);
  const [llmProvider, setLlmProvider] = useState<"gemini" | "groq" | "openrouter">("gemini");
  const [apiKey, setApiKey] = useState("");
  const [category, setCategory] = useState("gaming");
  const [maxClips, setMaxClips] = useState(5);
  const [startRangeMin, setStartRangeMin] = useState("");
  const [endRangeMin, setEndRangeMin] = useState("");

  // Job & Clips State
  const [loading, setLoading] = useState(false);
  const [loadingText, setLoadingText] = useState("");
  const [jobId, setJobId] = useState("");
  const [offsets, setOffsets] = useState<number[]>([0]);
  const [clips, setClips] = useState<ClipCandidate[]>([]);
  const [selectedClipIdx, setSelectedClipIdx] = useState(0);
  const [previewSources, setPreviewSources] = useState<string[]>([]);

  // Studio Editor State
  const [aspectRatio, setAspectRatio] = useState<"9:16" | "16:9">("9:16");
  const [activeTab, setActiveTab] = useState<"layout" | "hook" | "subtitle" | "timeline" | "audio">("layout");
  const [activeLayerIdx, setActiveLayerIdx] = useState(0);
  const [layout, setLayout] = useState<LayoutConfig>(() => makePresetLayout("blur-fit", "9:16", 1));
  const [hook, setHook] = useState<HookConfig>({
    enabled: true,
    text: "MOMEN PALING PECAH MABAR HARI INI!",
    povBadge: "",
    durationMode: "5s",
    x: 50,
    y: 16,
    fontSize: 46,
    textColor: "#ffffff",
    highlightColor: "#facc15",
    bgColor: "#000000",
    bgOpacity: 0.75,
    borderRadius: 16,
  });
  const [subtitleStyle, setSubtitleStyle] = useState<SubtitleStyleConfig>({
    enabled: true,
    preset: "hormozi",
    y: 76,
    fontSize: 56,
    wordsPerLine: 3,
    primaryColor: "#ffffff",
    activeColor: "#facc15",
    bgColor: "#18181b",
  });
  const [audioMix, setAudioMix] = useState<AudioMixConfig>({
    povVolumes: [1.0, 0.0, 0.0],
    syncNudgeSec: [0, 0, 0],
    bgmFile: "",
    bgmVolume: 0.12,
  });

  const [rendering, setRendering] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState("");
  const [copiedMeta, setCopiedMeta] = useState(false);

  // Drag-to-Position Canvas Ref
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  const currentClip = clips[selectedClipIdx];

  const handleAnalyze = async () => {
    const validUrls = urls.map((u) => u.trim()).filter(Boolean);
    if (!validUrls.length || !apiKey.trim()) {
      alert("Isi minimal 1 URL YouTube dan API Key LLM terlebih dahulu.");
      return;
    }
    setLoading(true);
    setLoadingText(
      validUrls.length > 1
        ? "Menyelaraskan audio Multi-POV, transkripsi, & deteksi momen..."
        : "Mengekstrak audio, transkripsi, & mendeteksi momen viral..."
    );


  const fetchViaLaptopAndUpload = async (
    jId: string,
    url: string,
    mode: "audio" | "preview" | "hq",
    filename: string,
    startSec?: number,
    endSec?: number
  ) => {
    const r = await fetch("/local-api/fetch-and-upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        backendUrl: backendUrl.replace(/\/$/, ""),
        jobId: jId,
        url,
        mode,
        filename,
        startSec,
        endSec,
      }),
    });
    if (!r.ok) {
      const errData = await r.json().catch(() => ({}));
      throw new Error(errData.error || (await r.text()));
    }
  };

    try {
      const cleanBackend = backendUrl.replace(/\/$/, "");
      const newJobId = "job_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      setLoadingText("Mengunduh audio YouTube via IP laptop & mengirim ke InstaBox...");
      for (let idx = 0; idx < validUrls.slice(0, 3).length; idx++) {
        await fetchViaLaptopAndUpload(newJobId, validUrls[idx], "audio", `audio_pov_${idx}.m4a`);
      }

      setLoadingText(
        validUrls.length > 1
          ? "Menyelaraskan audio Multi-POV, transkripsi, & deteksi momen..."
          : "Mengekstrak audio, transkripsi, & mendeteksi momen viral..."
      );
      const startRes = await fetch(`${cleanBackend}/api/analyze-start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          job_id: newJobId,
          urls: validUrls,
          llm_provider: llmProvider,
          api_key: apiKey,
          max_clips: maxClips,
          category,
          start_range_sec: startRangeMin ? parseFloat(startRangeMin) * 60 : null,
          end_range_sec: endRangeMin ? parseFloat(endRangeMin) * 60 : null,
        }),
      });
      if (!startRes.ok) throw new Error(await startRes.text());

      let data: any = null;
      while (true) {
        await new Promise((r) => setTimeout(r, 3000));
        const stRes = await fetch(`${cleanBackend}/api/analyze-status/${newJobId}`);
        if (!stRes.ok) throw new Error(await stRes.text());
        const st = await stRes.json();
        if (st.progress) setLoadingText(st.progress);
        if (st.status === "done") {
          data = st.result;
          break;
        }
        if (st.status === "error") {
          throw new Error(st.error || "Analisis gagal di server InstaBox.");
        }
      }

      setJobId(data.job_id);
      setOffsets(data.offsets);
      setClips(data.clips);
      setSelectedClipIdx(0);

      const defaultPreset = validUrls.length > 1 ? "auto-switch" : "blur-fit";
      setLayout(makePresetLayout(defaultPreset, aspectRatio, validUrls.length));

      if (data.clips.length > 0) {
        setHook((h) => ({ ...h, text: data.clips[0].hook_text || data.clips[0].title }));
        await loadClipPreview(data.job_id, validUrls, data.offsets, data.clips[0]);
      }
    } catch (err: any) {
      alert("Gagal analisis: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadClipPreview = async (jId: string, validUrls: string[], offs: number[], clip: ClipCandidate) => {
    setLoadingText("Menyiapkan potongan video preview dari InstaBox...");
    setLoading(true);
    try {
      const cleanBackend = backendUrl.replace(/\/$/, "");
      for (let idx = 0; idx < validUrls.slice(0, 3).length; idx++) {
        const povStart = Math.max(0, clip.start_sec + (offs[idx] || 0));
        const povEnd = Math.max(povStart + 1.0, clip.end_sec + (offs[idx] || 0));
        await fetchViaLaptopAndUpload(
          jId,
          validUrls[idx],
          "preview",
          `prev_${Math.trunc(clip.start_sec)}_pov${idx}.mp4`,
          povStart,
          povEnd
        );
      }
      const res = await fetch(`${cleanBackend}/api/prepare-preview`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          job_id: jId,
          urls: validUrls,
          offsets: offs,
          start_sec: clip.start_sec,
          end_sec: clip.end_sec,
        }),
      });
      const data = await res.json();
      setPreviewSources(data.preview_urls.map((p: string) => `${backendUrl}${p}`));
      setDownloadUrl("");
    } catch (err: any) {
      alert("Gagal memuat preview: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const selectClip = async (idx: number) => {
    setSelectedClipIdx(idx);
    const target = clips[idx];
    setHook((h) => ({ ...h, text: target.hook_text || target.title }));
    const validUrls = urls.map((u) => u.trim()).filter(Boolean);
    await loadClipPreview(jobId, validUrls, offsets, target);
  };

  // Update Word in Subtitle Editor
  const updateWord = (wordIdx: number, patch: Partial<WordItem>) => {
    setClips((prev) =>
      prev.map((c, idx) => {
        if (idx !== selectedClipIdx) return c;
        const nextWords = [...c.words];
        nextWords[wordIdx] = { ...nextWords[wordIdx], ...patch };
        return { ...c, words: nextWords };
      })
    );
  };

  const deleteWord = (wordIdx: number) => {
    setClips((prev) =>
      prev.map((c, idx) => {
        if (idx !== selectedClipIdx) return c;
        return { ...c, words: c.words.filter((_, i) => i !== wordIdx) };
      })
    );
  };

  // Update Cuts / Auto-Switch POV / Speed
  const updateCut = (cutIdx: number, patch: Partial<CutSegment>) => {
    setClips((prev) =>
      prev.map((c, idx) => {
        if (idx !== selectedClipIdx) return c;
        const nextCuts = [...c.cuts];
        nextCuts[cutIdx] = { ...nextCuts[cutIdx], ...patch };
        return { ...c, cuts: nextCuts };
      })
    );
  };

  const updateLayer = (layerIdx: number, patch: Partial<LayoutConfig["layers"][0]>) => {
    setLayout((prev) => {
      const next = [...prev.layers];
      next[layerIdx] = { ...next[layerIdx], ...patch };
      return { ...prev, layers: next };
    });
  };

  const totalFrames = useMemo(() => {
    if (!currentClip) return 300;
    const sec = currentClip.cuts.reduce(
      (acc, c) => acc + Math.max(0.1, (c.end - c.start) / (c.speed || 1)),
      0
    );
    return Math.max(30, Math.round(sec * 30));
  }, [currentClip]);

  const handleRenderFinal = async () => {
    if (!currentClip) return;
    setRendering(true);
    setDownloadUrl("");
    try {
      const cleanBackend = backendUrl.replace(/\/$/, "");
      const validUrls = urls.map((u) => u.trim()).filter(Boolean);
      for (let idx = 0; idx < validUrls.slice(0, 3).length; idx++) {
        const povStart = Math.max(0, currentClip.start_sec + (offsets[idx] || 0));
        const povEnd = Math.max(povStart + 1.0, currentClip.end_sec + (offsets[idx] || 0));
        await fetchViaLaptopAndUpload(
          jobId,
          validUrls[idx],
          "hq",
          `hq_${Math.trunc(currentClip.start_sec)}_pov${idx}.mp4`,
          povStart,
          povEnd
        );
      }
      const res = await fetch(`${cleanBackend}/api/render`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          job_id: jobId,
          urls: validUrls,
          offsets,
          start_sec: currentClip.start_sec,
          end_sec: currentClip.end_sec,
          aspect_ratio: aspectRatio,
          words: currentClip.words,
          cuts: currentClip.cuts,
          layout,
          hook,
          subtitle_style: subtitleStyle,
          audio_mix: audioMix,
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setDownloadUrl(`${backendUrl}${data.download_url}`);
    } catch (err: any) {
      alert("Gagal render di InstaBox: " + err.message);
    } finally {
      setRendering(false);
    }
  };

  const copyMetadata = () => {
    if (!currentClip) return;
    const text = `${currentClip.title}

${currentClip.hashtags.join(" ")}`;
    navigator.clipboard.writeText(text);
    setCopiedMeta(true);
    setTimeout(() => setCopiedMeta(false), 2000);
  };

  const validUrlCount = urls.filter((u) => u.trim()).length;
  const povBadgeColors = [
    "bg-amber-400/15 text-amber-300 border-amber-400/30",
    "bg-cyan-400/15 text-cyan-300 border-cyan-400/30",
    "bg-violet-400/15 text-violet-300 border-violet-400/30",
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#07080d] text-zinc-100 relative overflow-x-hidden">
      {/* Ambient Studio Glow */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(251,191,36,0.10),transparent_65%)] z-0" />

      {/* TOP BAR */}
      <header className="relative z-10 border-b border-white/10 bg-[#0b0d14]/80 backdrop-blur-xl px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-br from-amber-400 via-amber-500 to-orange-500 text-zinc-950 p-2.5 rounded-xl shadow-lg shadow-amber-500/20">
            <Scissors className="w-5 h-5 stroke-[2.4]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-extrabold text-base tracking-tight bg-gradient-to-r from-white via-zinc-100 to-zinc-400 bg-clip-text text-transparent">
                Smart Auto-Clipper Studio
              </h1>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30">
                Multi-POV
              </span>
            </div>
            <p className="text-[11px] text-zinc-400">
              Auto-Sync Mabar • Unlimited Duration • Dual 9:16 &amp; 16:9 Engine
            </p>
          </div>
        </div>

        {/* Aspect Ratio Switcher */}
        <div className="flex items-center bg-black/50 p-1 rounded-xl border border-white/10 shadow-inner">
          <button
            onClick={() => {
              setAspectRatio("9:16");
              setLayout(makePresetLayout("blur-fit", "9:16", validUrlCount));
            }}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              aspectRatio === "9:16"
                ? "bg-gradient-to-r from-amber-400 to-orange-400 text-zinc-950 shadow-md shadow-amber-500/20"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" /> 9:16 Vertical
          </button>
          <button
            onClick={() => {
              setAspectRatio("16:9");
              setLayout(makePresetLayout("single-crop", "16:9", validUrlCount));
            }}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              aspectRatio === "16:9"
                ? "bg-gradient-to-r from-amber-400 to-orange-400 text-zinc-950 shadow-md shadow-amber-500/20"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <Monitor className="w-3.5 h-3.5" /> 16:9 Landscape
          </button>
        </div>

        {/* Backend Status + URL */}
        <div className="flex items-center gap-2 bg-black/40 border border-white/10 rounded-xl px-3 py-1.5">
          <span
            className={`w-2 h-2 rounded-full ${
              backendUrl.trim() ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)] animate-pulse" : "bg-zinc-600"
            }`}
            title="Status URL InstaBox"
          />
          <input
            value={backendUrl}
            onChange={(e) => setBackendUrl(e.target.value)}
            placeholder="URL InstaBox (https://...)"
            className="bg-transparent text-xs w-56 text-zinc-200 placeholder:text-zinc-500 outline-none font-mono"
          />
        </div>
      </header>

      {/* SMART INPUT DOCK */}
      <section className="relative z-10 border-b border-white/10 bg-[#0d1018]/70 backdrop-blur-md px-5 py-4">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-6 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                Link YouTube (1 Link = Solo, 2–3 Link = Auto-Sync Mabar)
              </label>
              {urls.length < 3 && (
                <button
                  onClick={() => setUrls([...urls, ""])}
                  className="text-xs text-amber-300 hover:text-amber-200 bg-amber-400/10 hover:bg-amber-400/20 border border-amber-400/25 px-2.5 py-1 rounded-lg flex items-center gap-1 font-semibold transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Tambah POV Teman
                </button>
              )}
            </div>
            <div className="space-y-2">
              {urls.map((u, idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <span
                    className={`text-[11px] font-bold px-2.5 py-2 rounded-lg border shrink-0 ${
                      povBadgeColors[idx] || povBadgeColors[0]
                    }`}
                  >
                    POV {idx + 1}
                  </span>
                  <input
                    value={u}
                    onChange={(e) => {
                      const next = [...urls];
                      next[idx] = e.target.value;
                      setUrls(next);
                    }}
                    placeholder={
                      idx === 0
                        ? "Tempel URL YouTube Utama (diunduh lewat IP laptop)..."
                        : "Tempel URL YouTube Teman Mabar..."
                    }
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-amber-400/70 focus:ring-2 focus:ring-amber-400/15 outline-none transition"
                  />
                  {idx > 0 && (
                    <button
                      onClick={() => setUrls(urls.filter((_, i) => i !== idx))}
                      className="p-2 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] font-medium text-zinc-400 block mb-1">Provider LLM Gratis</label>
              <select
                value={llmProvider}
                onChange={(e) => setLlmProvider(e.target.value as any)}
                className="w-full bg-black/50 border border-white/10 rounded-xl px-2.5 py-2 text-xs text-zinc-200 focus:border-amber-400/60 outline-none"
              >
                <option value="gemini">Google Gemini (Free API)</option>
                <option value="groq">Groq Cloud (Free API)</option>
                <option value="openrouter">OpenRouter (:free)</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-medium text-zinc-400 block mb-1">API Key LLM</label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="AIzaSy... / gsk_..."
                className="w-full bg-black/50 border border-white/10 rounded-xl px-2.5 py-2 text-xs text-zinc-200 focus:border-amber-400/60 outline-none font-mono"
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-zinc-400 block mb-1">Kategori &amp; Klip</label>
              <div className="flex gap-1.5">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-black/50 border border-white/10 rounded-xl px-2 py-2 text-xs text-zinc-200 outline-none"
                >
                  <option value="gaming">Gaming / Mabar</option>
                  <option value="podcast">Podcast / Ngobrol</option>
                  <option value="football">Bola / Sports</option>
                </select>
                <input
                  type="number"
                  min={1}
                  max={15}
                  value={maxClips}
                  onChange={(e) => setMaxClips(Number(e.target.value))}
                  className="w-14 bg-black/50 border border-white/10 rounded-xl px-2 py-2 text-xs text-center font-mono text-zinc-200 outline-none"
                />
              </div>
            </div>
            <div>
              <label className="text-[11px] font-medium text-zinc-400 block mb-1">Rentang Menit (Opsional)</label>
              <div className="flex gap-1.5 items-center">
                <input
                  value={startRangeMin}
                  onChange={(e) => setStartRangeMin(e.target.value)}
                  placeholder="Awal"
                  className="w-full bg-black/50 border border-white/10 rounded-xl px-2.5 py-2 text-xs text-center font-mono outline-none"
                />
                <span className="text-zinc-500 text-xs">–</span>
                <input
                  value={endRangeMin}
                  onChange={(e) => setEndRangeMin(e.target.value)}
                  placeholder="Akhir"
                  className="w-full bg-black/50 border border-white/10 rounded-xl px-2.5 py-2 text-xs text-center font-mono outline-none"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-2">
            <button
              onClick={handleAnalyze}
              disabled={loading}
              className="w-full bg-gradient-to-r from-amber-400 via-amber-300 to-orange-400 hover:brightness-105 active:scale-[0.98] disabled:opacity-50 text-zinc-950 font-extrabold py-3 px-4 rounded-xl flex items-center justify-center gap-2 text-sm shadow-xl shadow-amber-500/20 transition-all"
            >
              {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {loading ? "Memproses..." : "Smart Detect"}
            </button>
          </div>
        </div>
      </section>

      {loading && (
        <div className="relative z-10 bg-gradient-to-r from-amber-500/10 via-orange-500/15 to-amber-500/10 border-b border-amber-400/25 px-5 py-2.5 text-xs text-amber-200 flex items-center justify-center gap-2.5 font-medium">
          <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-400" />
          <span>{loadingText}</span>
        </div>
      )}

      {/* MAIN STUDIO WORKSPACE */}
      <main className="relative z-10 flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        {/* LEFT SIDEBAR: KANDIDAT KLIP */}
        <aside className="lg:col-span-3 border-r border-white/10 p-4 overflow-y-auto space-y-3 bg-[#0a0c12]/80">
          <div className="flex items-center justify-between pb-1 border-b border-white/5">
            <h2 className="text-[11px] font-bold uppercase tracking-widest text-zinc-400">
              Momen Terdeteksi ({clips.length})
            </h2>
            {offsets.length > 1 && (
              <span className="text-[11px] font-mono bg-emerald-500/10 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/30">
                Sync: {offsets.slice(1).map((o) => `${o > 0 ? "+" : ""}${o}s`).join(", ")}
              </span>
            )}
          </div>

          {clips.length === 0 ? (
            <div className="text-center py-14 text-zinc-500 text-xs space-y-3 border border-dashed border-white/10 rounded-2xl p-5 bg-white/[0.02]">
              <div className="w-11 h-11 rounded-2xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center mx-auto">
                <Wand2 className="w-5 h-5 text-amber-400" />
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-zinc-300">Siap Mencari Momen Viral</p>
                <p className="text-[11px] text-zinc-500 leading-relaxed">
                  Tempel 1–3 link YouTube di atas lalu klik <span className="text-amber-300 font-semibold">Smart Detect</span>.
                </p>
              </div>
            </div>
          ) : (
            clips.map((c, idx) => {
              const isSelected = selectedClipIdx === idx;
              return (
                <div
                  key={c.id}
                  onClick={() => selectClip(idx)}
                  className={`p-3.5 rounded-2xl border cursor-pointer transition-all space-y-2 relative overflow-hidden ${
                    isSelected
                      ? "bg-gradient-to-br from-amber-400/12 via-zinc-900 to-zinc-900 border-amber-400/70 shadow-lg shadow-amber-500/10"
                      : "bg-white/[0.02] border-white/10 hover:border-white/20 hover:bg-white/[0.04]"
                  }`}
                >
                  {isSelected && <div className="absolute left-0 top-0 bottom-0 w-1 bg-amber-400" />}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-400/15 text-amber-300 border border-amber-400/25">
                      Viral {c.viral_score}
                    </span>
                    <span className="text-[11px] font-mono text-zinc-400 bg-black/40 px-2 py-0.5 rounded-md border border-white/5">
                      {Math.floor(c.start_sec / 60)}:{String(Math.floor(c.start_sec % 60)).padStart(2, "0")} –{" "}
                      {Math.floor(c.end_sec / 60)}:{String(Math.floor(c.end_sec % 60)).padStart(2, "0")}
                    </span>
                  </div>
                  <div className="w-full h-1 rounded-full bg-white/5 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-400 to-orange-400 rounded-full"
                      style={{ width: `${Math.min(100, Math.max(15, c.viral_score))}%` }}
                    />
                  </div>
                  <p className="text-xs font-bold text-zinc-100 line-clamp-2 leading-snug">{c.title}</p>
                  <p className="text-[11px] text-zinc-400 line-clamp-2 leading-relaxed">{c.hook_reason}</p>
                </div>
              );
            })
          )}
        </aside>

        {/* CENTER: LIVE REMOTION PLAYER CANVAS (DRAG-TO-FRAME) */}
        <section className="lg:col-span-5 flex flex-col items-center justify-center p-6 studio-grid-bg relative overflow-y-auto">
          <div className="mb-3 flex items-center gap-2 text-[11px] font-medium text-zinc-400 bg-black/50 backdrop-blur px-3 py-1 rounded-full border border-white/10">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            <span>
              Canvas Aktif: <b className="text-zinc-200">{aspectRatio}</b> • Drag untuk geser{" "}
              <b className="text-amber-300">POV {activeLayerIdx + 1}</b>
            </span>
          </div>

          <div
            onMouseDown={(e) => {
              const l = layout.layers[activeLayerIdx];
              if (!l) return;
              dragRef.current = { startX: e.clientX, startY: e.clientY, origX: l.x, origY: l.y };
            }}
            onMouseMove={(e) => {
              if (!dragRef.current) return;
              const dx = ((e.clientX - dragRef.current.startX) / 320) * 100;
              const dy = ((e.clientY - dragRef.current.startY) / 480) * 100;
              updateLayer(activeLayerIdx, {
                x: Math.round(dragRef.current.origX + dx),
                y: Math.round(dragRef.current.origY + dy),
              });
            }}
            onMouseUp={() => (dragRef.current = null)}
            onMouseLeave={() => (dragRef.current = null)}
            className="rounded-2xl overflow-hidden ring-1 ring-white/15 bg-black shadow-[0_24px_80px_-12px_rgba(0,0,0,0.95)] cursor-move select-none"
            style={{
              width: aspectRatio === "9:16" ? "320px" : "100%",
              maxWidth: aspectRatio === "9:16" ? "320px" : "560px",
              aspectRatio: aspectRatio === "9:16" ? "9 / 16" : "16 / 9",
            }}
          >
            <Player
              component={AutoClipComposition}
              inputProps={{
                videoSources: previewSources,
                durationInFrames: totalFrames,
                words: currentClip?.words || [],
                cuts: currentClip?.cuts || [{ id: "c0", start: 0, end: 10, activePov: 0, speed: 1 }],
                layout,
                hook,
                subtitleStyle,
                audioMix,
              }}
              durationInFrames={totalFrames}
              compositionWidth={aspectRatio === "9:16" ? 1080 : 1920}
              compositionHeight={aspectRatio === "9:16" ? 1920 : 1080}
              fps={30}
              controls
              loop
              style={{ width: "100%", height: "100%" }}
            />
          </div>

          {/* EXPORT BAR */}
          {currentClip && (
            <div className="mt-5 w-full max-w-md flex flex-wrap items-center justify-center gap-2.5">
              <button
                onClick={handleRenderFinal}
                disabled={rendering}
                className="bg-gradient-to-r from-emerald-400 to-teal-400 hover:brightness-105 disabled:opacity-50 text-zinc-950 font-extrabold text-xs px-5 py-2.5 rounded-xl flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition"
              >
                {rendering ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                {rendering ? "Merender di InstaBox..." : `Render ${aspectRatio} Final`}
              </button>

              <button
                onClick={copyMetadata}
                className="bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-100 text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center gap-1.5 transition"
              >
                {copiedMeta ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedMeta ? "Tersalin!" : "Copy Judul & Tagar"}
              </button>

              {downloadUrl && (
                <a
                  href={downloadUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-gradient-to-r from-amber-400 to-orange-400 text-zinc-950 font-extrabold text-xs px-4 py-2.5 rounded-xl shadow-lg shadow-amber-500/20"
                >
                  Unduh MP4 Sekarang
                </a>
              )}
            </div>
          )}
        </section>

        {/* RIGHT INSPECTOR: 5 MENU EDIT LENGKAP */}
        <aside className="lg:col-span-4 border-l border-white/10 bg-[#0a0c12]/90 flex flex-col overflow-hidden">
          {/* 5 TABS */}
          <div className="p-2 border-b border-white/10 bg-black/30">
            <div className="grid grid-cols-5 gap-1 bg-black/50 p-1 rounded-xl border border-white/5">
              {[
                { id: "layout", label: "Layout", icon: Layers },
                { id: "hook", label: "Hook", icon: Type },
                { id: "subtitle", label: "Subtitle", icon: MessageSquareText },
                { id: "timeline", label: "Auto-Cut", icon: Scissors },
                { id: "audio", label: "Audio", icon: Volume2 },
              ].map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setActiveTab(t.id as any)}
                    className={`py-2 rounded-lg flex flex-col items-center gap-1 text-[11px] font-semibold transition-all ${
                      active
                        ? "bg-amber-400/15 text-amber-300 border border-amber-400/30 shadow-sm"
                        : "text-zinc-400 hover:text-zinc-200 border border-transparent"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* TAB CONTENT */}
          <div className="p-4 overflow-y-auto space-y-4 text-xs flex-1">
            {/* TAB 1: LAYOUT & FRAMING */}
            {activeTab === "layout" && (
              <div className="space-y-4">
                <div>
                  <label className="font-bold text-zinc-200 block mb-2">Preset Tata Letak ({aspectRatio})</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(aspectRatio === "9:16"
                      ? [
                          { id: "blur-fit", name: "Solo Blur-Fit" },
                          { id: "single-crop", name: "Full Screen Crop" },
                          { id: "split-vertical", name: "Mabar Split Atas-Bawah" },
                          { id: "pip-corner", name: "Gameplay + Facecam PiP" },
                          { id: "auto-switch", name: "Auto-Switch Kamera" },
                        ]
                      : [
                          { id: "single-crop", name: "Full Landscape" },
                          { id: "side-by-side", name: "2 POV Kiri-Kanan" },
                          { id: "pip-corner", name: "Main + Facecam PiP" },
                          { id: "auto-switch", name: "Auto-Switch Kamera" },
                        ]
                    ).map((p) => (
                      <button
                        key={p.id}
                        onClick={() => setLayout(makePresetLayout(p.id as any, aspectRatio, validUrlCount))}
                        className={`p-2.5 rounded-xl border text-left font-medium transition ${
                          layout.preset === p.id
                            ? "bg-amber-400/15 border-amber-400/60 text-amber-200 shadow-sm"
                            : "bg-white/[0.02] border-white/10 text-zinc-300 hover:border-white/20"
                        }`}
                      >
                        {p.name}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center justify-between bg-white/[0.02] p-3 rounded-xl border border-white/10 cursor-pointer">
                  <span className="font-medium text-zinc-200">Latar Belakang Blur</span>
                  <input
                    type="checkbox"
                    checked={layout.blurBackground}
                    onChange={(e) => setLayout({ ...layout, blurBackground: e.target.checked })}
                    className="accent-amber-400 w-4 h-4"
                  />
                </label>

                {/* Layer Selector */}
                <div>
                  <label className="font-bold text-zinc-200 block mb-2">Edit Detail Layer POV</label>
                  <div className="flex gap-1.5 mb-3">
                    {[0, 1, 2].map((idx) => (
                      <button
                        key={idx}
                        onClick={() => setActiveLayerIdx(idx)}
                        className={`flex-1 py-2 rounded-xl font-bold border transition ${
                          activeLayerIdx === idx
                            ? "bg-amber-400 text-zinc-950 border-amber-300 shadow-md shadow-amber-500/15"
                            : "bg-white/[0.02] text-zinc-400 border-white/10 hover:text-zinc-200"
                        }`}
                      >
                        POV {idx + 1}
                      </button>
                    ))}
                  </div>

                  {layout.layers[activeLayerIdx] && (
                    <div className="space-y-3 bg-white/[0.02] p-3.5 rounded-2xl border border-white/10">
                      <label className="flex justify-between items-center cursor-pointer">
                        <span className="font-medium text-zinc-200">Tampilkan Layer POV {activeLayerIdx + 1}</span>
                        <input
                          type="checkbox"
                          checked={layout.layers[activeLayerIdx].visible}
                          onChange={(e) => updateLayer(activeLayerIdx, { visible: e.target.checked })}
                          className="accent-amber-400 w-4 h-4"
                        />
                      </label>
                      <div>
                        <div className="flex justify-between text-zinc-400 mb-1.5">
                          <span>Zoom Dalam Kotak</span>
                          <span className="font-mono text-amber-300">{layout.layers[activeLayerIdx].scale}x</span>
                        </div>
                        <input
                          type="range"
                          min={0.5}
                          max={3}
                          step={0.05}
                          value={layout.layers[activeLayerIdx].scale}
                          onChange={(e) => updateLayer(activeLayerIdx, { scale: Number(e.target.value) })}
                          className="w-full"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-zinc-400 mb-1.5">
                          <span>Geser Crop Horizontal (Facecam)</span>
                          <span className="font-mono text-amber-300">{layout.layers[activeLayerIdx].innerPanX}%</span>
                        </div>
                        <input
                          type="range"
                          min={-50}
                          max={50}
                          value={layout.layers[activeLayerIdx].innerPanX}
                          onChange={(e) => updateLayer(activeLayerIdx, { innerPanX: Number(e.target.value) })}
                          className="w-full"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <span className="text-zinc-400">Lebar Kotak (%)</span>
                          <input
                            type="number"
                            value={layout.layers[activeLayerIdx].widthPct}
                            onChange={(e) => updateLayer(activeLayerIdx, { widthPct: Number(e.target.value) })}
                            className="w-full bg-black/50 border border-white/10 rounded-lg px-2.5 py-1.5 mt-1 font-mono outline-none"
                          />
                        </div>
                        <div>
                          <span className="text-zinc-400">Tinggi Kotak (%)</span>
                          <input
                            type="number"
                            value={layout.layers[activeLayerIdx].heightPct}
                            onChange={(e) => updateLayer(activeLayerIdx, { heightPct: Number(e.target.value) })}
                            className="w-full bg-black/50 border border-white/10 rounded-lg px-2.5 py-1.5 mt-1 font-mono outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: HOOK & JUDUL BEBAS */}
            {activeTab === "hook" && (
              <div className="space-y-3.5">
                <label className="flex items-center justify-between bg-white/[0.02] p-3 rounded-xl border border-white/10 cursor-pointer">
                  <span className="font-bold text-zinc-200">Aktifkan Hook / Judul Atas</span>
                  <input
                    type="checkbox"
                    checked={hook.enabled}
                    onChange={(e) => setHook({ ...hook, enabled: e.target.checked })}
                    className="accent-amber-400 w-4 h-4"
                  />
                </label>

                <div>
                  <label className="text-zinc-400 block mb-1.5">Teks Hook Bebas</label>
                  <textarea
                    rows={3}
                    value={hook.text}
                    onChange={(e) => setHook({ ...hook, text: e.target.value })}
                    className="w-full bg-black/50 border border-white/10 rounded-xl p-3 text-sm font-semibold focus:border-amber-400/60 outline-none"
                  />
                </div>

                <div>
                  <label className="text-zinc-400 block mb-1.5">Badge POV / Channel (Opsional)</label>
                  <input
                    value={hook.povBadge}
                    onChange={(e) => setHook({ ...hook, povBadge: e.target.value })}
                    placeholder="Contoh: POV: PLAYER A"
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-zinc-400 block mb-1.5">Durasi Tampil</label>
                    <select
                      value={hook.durationMode}
                      onChange={(e) => setHook({ ...hook, durationMode: e.target.value as any })}
                      className="w-full bg-black/50 border border-white/10 rounded-xl px-2.5 py-2 outline-none"
                    >
                      <option value="3s">3 Detik Pertama</option>
                      <option value="5s">5 Detik Pertama</option>
                      <option value="always">Sepanjang Klip</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-zinc-400 block mb-1.5">
                      Ukuran Font <span className="font-mono text-amber-300">({hook.fontSize}px)</span>
                    </label>
                    <input
                      type="range"
                      min={24}
                      max={80}
                      value={hook.fontSize}
                      onChange={(e) => setHook({ ...hook, fontSize: Number(e.target.value) })}
                      className="w-full mt-2.5"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-zinc-400 mb-1.5">
                    <span>Posisi Vertikal Hook</span>
                    <span className="font-mono text-amber-300">{hook.y}%</span>
                  </div>
                  <input
                    type="range"
                    min={8}
                    max={85}
                    value={hook.y}
                    onChange={(e) => setHook({ ...hook, y: Number(e.target.value) })}
                    className="w-full"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-zinc-400 block mb-1.5">Warna Teks</label>
                    <input
                      type="color"
                      value={hook.textColor}
                      onChange={(e) => setHook({ ...hook, textColor: e.target.value })}
                      className="w-full h-9 bg-black/50 border border-white/10 rounded-xl cursor-pointer p-1"
                    />
                  </div>
                  <div>
                    <label className="text-zinc-400 block mb-1.5">
                      Opasitas Kotak <span className="font-mono text-amber-300">({Math.round(hook.bgOpacity * 100)}%)</span>
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={hook.bgOpacity}
                      onChange={(e) => setHook({ ...hook, bgOpacity: Number(e.target.value) })}
                      className="w-full mt-2.5"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: SUBTITLE EDITOR PER-KATA */}
            {activeTab === "subtitle" && (
              <div className="space-y-3.5">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-zinc-400 block mb-1.5">Gaya Subtitle</label>
                    <select
                      value={subtitleStyle.preset}
                      onChange={(e) => setSubtitleStyle({ ...subtitleStyle, preset: e.target.value as any })}
                      className="w-full bg-black/50 border border-white/10 rounded-xl px-2.5 py-2 outline-none"
                    >
                      <option value="hormozi">Hormozi Bold</option>
                      <option value="boxed">Boxed Highlight</option>
                      <option value="neon">Neon Glow</option>
                      <option value="minimal">Minimalis</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-zinc-400 block mb-1.5">Kata per Baris</label>
                    <input
                      type="number"
                      min={1}
                      max={6}
                      value={subtitleStyle.wordsPerLine}
                      onChange={(e) => setSubtitleStyle({ ...subtitleStyle, wordsPerLine: Number(e.target.value) })}
                      className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 font-mono outline-none"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-zinc-400 mb-1.5">
                    <span>Posisi Vertikal Subtitle</span>
                    <span className="font-mono text-amber-300">{subtitleStyle.y}%</span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={90}
                    value={subtitleStyle.y}
                    onChange={(e) => setSubtitleStyle({ ...subtitleStyle, y: Number(e.target.value) })}
                    className="w-full"
                  />
                </div>

                <div>
                  <label className="font-bold text-zinc-200 block mb-2">
                    Koreksi Teks Per-Kata (Klik Edit / ★ Highlight)
                  </label>
                  <div className="bg-black/40 border border-white/10 rounded-2xl p-3 max-h-72 overflow-y-auto flex flex-wrap gap-1.5">
                    {currentClip?.words.map((w, idx) => (
                      <div
                        key={w.id}
                        className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border transition ${
                          w.highlight
                            ? "bg-amber-400/20 border-amber-400/60 text-amber-200"
                            : "bg-white/[0.03] border-white/10 text-zinc-200"
                        }`}
                      >
                        <input
                          value={w.word}
                          onChange={(e) => updateWord(idx, { word: e.target.value })}
                          style={{ width: `${Math.max(3, w.word.length + 1)}ch` }}
                          className="bg-transparent outline-none font-medium text-xs"
                        />
                        <button
                          onClick={() => updateWord(idx, { highlight: !w.highlight })}
                          title="Tandai Highlight"
                          className="text-[10px] text-amber-400 hover:scale-125 transition"
                        >
                          ★
                        </button>
                        <button
                          onClick={() => deleteWord(idx)}
                          title="Hapus Kata"
                          className="text-[10px] text-zinc-500 hover:text-red-400"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: TIMELINE & SMART AUTO-CUT */}
            {activeTab === "timeline" && (
              <div className="space-y-3">
                <p className="text-zinc-400 leading-relaxed">
                  Segmen aktif hasil <b className="text-zinc-200">Smart Auto-Cut</b> (jeda hening dibuang otomatis). Atur kamera POV aktif atau kecepatan per segmen:
                </p>

                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {currentClip?.cuts.map((cut, idx) => (
                    <div key={cut.id} className="bg-white/[0.02] border border-white/10 p-3 rounded-2xl space-y-2">
                      <div className="flex items-center justify-between font-semibold">
                        <span className="text-amber-300 font-mono">
                          #{idx + 1} ({cut.start}s – {cut.end}s)
                        </span>
                        <select
                          value={cut.activePov}
                          onChange={(e) => updateCut(idx, { activePov: Number(e.target.value) })}
                          className="bg-black/60 border border-white/10 rounded-lg px-2 py-1 text-[11px] outline-none"
                        >
                          {urls.map((_, pIdx) => (
                            <option key={pIdx} value={pIdx}>
                              Kamera POV {pIdx + 1}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <label className="flex items-center gap-1.5 text-zinc-300">
                          <span>Speed:</span>
                          <select
                            value={cut.speed}
                            onChange={(e) => updateCut(idx, { speed: Number(e.target.value) })}
                            className="bg-black/60 border border-white/10 rounded-lg px-2 py-0.5 font-mono outline-none"
                          >
                            <option value={1}>1.0x</option>
                            <option value={1.15}>1.15x</option>
                            <option value={1.25}>1.25x</option>
                          </select>
                        </label>

                        <label className="flex items-center gap-1.5 text-zinc-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(cut.zoomPunch)}
                            onChange={(e) => updateCut(idx, { zoomPunch: e.target.checked })}
                            className="accent-amber-400"
                          />
                          <span>Zoom Punch</span>
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 5: AUDIO & SYNC MIXER */}
            {activeTab === "audio" && (
              <div className="space-y-4">
                <div>
                  <label className="font-bold text-zinc-200 block mb-2.5">
                    Volume &amp; Fine-Tune Sinkronisasi Mabar (Anti-Echo)
                  </label>
                  <div className="space-y-2.5">
                    {urls.map((_, idx) => (
                      <div key={idx} className="bg-white/[0.02] border border-white/10 p-3.5 rounded-2xl space-y-2.5">
                        <div className="flex justify-between font-semibold">
                          <span className="text-zinc-200">Audio POV {idx + 1}</span>
                          <span className="font-mono text-amber-300">
                            {Math.round((audioMix.povVolumes[idx] ?? 0) * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          value={audioMix.povVolumes[idx] ?? 0}
                          onChange={(e) => {
                            const next = [...audioMix.povVolumes];
                            next[idx] = Number(e.target.value);
                            setAudioMix({ ...audioMix, povVolumes: next });
                          }}
                          className="w-full"
                        />

                        {idx > 0 && (
                          <div className="flex items-center justify-between pt-2 border-t border-white/10">
                            <span className="text-zinc-400 font-mono">
                              Sync: {(audioMix.syncNudgeSec[idx] ?? 0).toFixed(2)}s
                            </span>
                            <div className="flex gap-1">
                              {[-0.1, -0.05, 0.05, 0.1].map((delta) => (
                                <button
                                  key={delta}
                                  onClick={() => {
                                    const next = [...audioMix.syncNudgeSec];
                                    next[idx] = Number(((next[idx] ?? 0) + delta).toFixed(2));
                                    setAudioMix({ ...audioMix, syncNudgeSec: next });
                                  }}
                                  className="bg-black/50 hover:bg-white/10 px-2 py-1 rounded-lg border border-white/10 text-[11px] font-mono transition"
                                >
                                  {delta > 0 ? `+${delta}s` : `${delta}s`}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>
      </main>
    </div>
  );
}
