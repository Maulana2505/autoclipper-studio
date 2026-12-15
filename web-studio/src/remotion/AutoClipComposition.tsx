import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Audio,
  OffthreadVideo,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { AutoClipCompositionProps, WordItem } from "./types";

const resolveMedia = (src: string) => {
  if (!src) return "";
  return src.startsWith("http") ? src : staticFile(src);
};

export const AutoClipComposition: React.FC<AutoClipCompositionProps> = ({
  videoSources,
  words,
  cuts,
  layout,
  hook,
  subtitleStyle,
  audioMix,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Hitung timeline terkompresi berdasarkan cuts (Auto-Cut Hening)
  const timelineSegments = useMemo(() => {
    let cursorFrame = 0;
    return cuts.map((cut) => {
      const speed = cut.speed || 1.0;
      const rawDur = Math.max(0.1, cut.end - cut.start);
      const outDurSec = rawDur / speed;
      const durFrames = Math.max(1, Math.round(outDurSec * fps));
      const item = {
        ...cut,
        fromFrame: cursorFrame,
        durationInFrames: durFrames,
        rawStart: cut.start,
        rawEnd: cut.end,
        speed,
      };
      cursorFrame += durFrames;
      return item;
    });
  }, [cuts, fps]);

  // Pemetaan frame output -> waktu asli sumber video untuk sinkronisasi subtitle
  const mappedSourceTime = useMemo(() => {
    const activeSeg = timelineSegments.find(
      (s) => frame >= s.fromFrame && frame < s.fromFrame + s.durationInFrames
    );
    if (!activeSeg) return 0;
    const localSec = ((frame - activeSeg.fromFrame) / fps) * activeSeg.speed;
    return activeSeg.rawStart + localSec;
  }, [frame, fps, timelineSegments]);

  const activeCut = useMemo(() => {
    return (
      timelineSegments.find(
        (s) => frame >= s.fromFrame && frame < s.fromFrame + s.durationInFrames
      ) || timelineSegments[0]
    );
  }, [frame, timelineSegments]);

  // Grouping subtitle per N kata
  const captionLines = useMemo(() => {
    const perLine = Math.max(1, subtitleStyle.wordsPerLine || 3);
    const grouped: WordItem[][] = [];
    for (let i = 0; i < words.length; i += perLine) {
      grouped.push(words.slice(i, i + perLine));
    }
    return grouped;
  }, [words, subtitleStyle.wordsPerLine]);

  const activeLine = useMemo(() => {
    if (!subtitleStyle.enabled) return null;
    return captionLines.find((line) => {
      if (line.length === 0) return false;
      return (
        mappedSourceTime >= line[0].start &&
        mappedSourceTime <= line[line.length - 1].end + 0.15
      );
    });
  }, [captionLines, mappedSourceTime, subtitleStyle.enabled]);

  // Durasi Hook
  const showHook = useMemo(() => {
    if (!hook.enabled || !hook.text.trim()) return false;
    const elapsedSec = frame / fps;
    if (hook.durationMode === "3s") return elapsedSec <= 3.0;
    if (hook.durationMode === "5s") return elapsedSec <= 5.0;
    return true;
  }, [hook, frame, fps]);

  const primarySrc = videoSources[0] ? resolveMedia(videoSources[0]) : "";

  return (
    <AbsoluteFill style={{ backgroundColor: "#09090b", overflow: "hidden" }}>
      {/* SEQUENCE TIAP SEGMEN AUTO-CUT */}
      {timelineSegments.map((seg) => {
        const localFrame = frame - seg.fromFrame;
        const punchScale =
          seg.zoomPunch && localFrame >= 0 && localFrame < seg.durationInFrames
            ? interpolate(localFrame, [0, seg.durationInFrames], [1.0, 1.15])
            : 1.0;

        return (
          <Sequence
            key={seg.id}
            from={seg.fromFrame}
            durationInFrames={seg.durationInFrames}
          >
            {/* 1. BLURRED BACKGROUND (JIKA AKTIF) */}
            {layout.blurBackground && primarySrc && (
              <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
                <OffthreadVideo
                  src={primarySrc}
                  startFrom={Math.floor(seg.rawStart * fps)}
                  playbackRate={seg.speed}
                  muted
                  style={{
                    width: "180%",
                    height: "180%",
                    objectFit: "cover",
                    filter: "blur(32px) brightness(0.4)",
                  }}
                />
              </AbsoluteFill>
            )}

            {/* 2. MULTI-POV LAYERS */}
            {videoSources.map((src, povIdx) => {
              const resolved = resolveMedia(src);
              if (!resolved) return null;

              const layer = layout.layers[povIdx] || layout.layers[0];
              if (!layer || !layer.visible) return null;

              // Jika preset auto-switch aktif, hanya tampilkan POV yang dipilih sutradara AI di segmen ini
              if (layout.preset === "auto-switch" && seg.activePov !== povIdx) {
                return null;
              }

              const nudge = audioMix.syncNudgeSec?.[povIdx] || 0;
              const startFromFrame = Math.max(0, Math.floor((seg.rawStart + nudge) * fps));
              const vol = audioMix.povVolumes?.[povIdx] ?? (povIdx === 0 ? 1 : 0);

              return (
                <div
                  key={`${seg.id}_pov_${povIdx}`}
                  style={{
                    position: "absolute",
                    left: `${50 + layer.x}%`,
                    top: `${50 + layer.y}%`,
                    width: `${layer.widthPct}%`,
                    height: `${layer.heightPct}%`,
                    transform: `translate(-50%, -50%) scale(${punchScale})`,
                    overflow: "hidden",
                    borderRadius: `${layer.borderRadius}px`,
                    border:
                      layer.borderWidth > 0
                        ? `${layer.borderWidth}px solid ${layer.borderColor}`
                        : "none",
                    zIndex: layer.zIndex,
                    boxShadow: "0 18px 40px rgba(0,0,0,0.65)",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <OffthreadVideo
                    src={resolved}
                    startFrom={startFromFrame}
                    playbackRate={seg.speed}
                    volume={vol}
                    muted={vol <= 0.01}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      transform: `translate(${layer.innerPanX}%, ${layer.innerPanY}%) scale(${layer.scale})`,
                    }}
                  />
                </div>
              );
            })}
          </Sequence>
        );
      })}

      {/* 3. BGM AUDIO TRACK */}
      {audioMix.bgmFile && (
        <Audio
          src={resolveMedia(audioMix.bgmFile)}
          volume={audioMix.bgmVolume ?? 0.15}
          loop
        />
      )}

      {/* 4. CUSTOM HOOK / JUDUL BEBAS */}
      {showHook && (
        <div
          style={{
            position: "absolute",
            left: `${hook.x}%`,
            top: `${hook.y}%`,
            transform: "translate(-50%, -50%)",
            zIndex: 40,
            maxWidth: "88%",
            textAlign: "center",
            pointerEvents: "none",
          }}
        >
          {hook.povBadge && (
            <div
              style={{
                display: "inline-block",
                backgroundColor: "#EF4444",
                color: "#FFFFFF",
                fontWeight: 800,
                fontSize: `${Math.max(18, hook.fontSize * 0.45)}px`,
                padding: "4px 14px",
                borderRadius: "999px",
                marginBottom: "8px",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
              }}
            >
              {hook.povBadge}
            </div>
          )}
          <div
            style={{
              backgroundColor:
                hook.bgOpacity > 0
                  ? `${hook.bgColor}${Math.round(hook.bgOpacity * 255)
                      .toString(16)
                      .padStart(2, "0")}`
                  : "transparent",
              padding: hook.bgOpacity > 0 ? "14px 24px" : "0px",
              borderRadius: `${hook.borderRadius}px`,
              fontFamily: "Inter, system-ui, sans-serif",
              fontWeight: 900,
              fontSize: `${hook.fontSize}px`,
              lineHeight: 1.15,
              color: hook.textColor,
              textShadow:
                hook.bgOpacity === 0
                  ? "0 3px 0 #000, -2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000, 2px 2px 0 #000"
                  : "none",
            }}
          >
            {hook.text}
          </div>
        </div>
      )}

      {/* 5. DYNAMIC KARAOKE SUBTITLES */}
      {activeLine && (
        <div
          style={{
            position: "absolute",
            top: `${subtitleStyle.y}%`,
            left: "5%",
            right: "5%",
            transform: "translateY(-50%)",
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: "12px",
            zIndex: 50,
            pointerEvents: "none",
          }}
        >
          {activeLine.map((item) => {
            const isSpeaking =
              mappedSourceTime >= item.start &&
              mappedSourceTime <= item.end + 0.08;
            const isHot = isSpeaking || item.highlight;

            return (
              <span
                key={item.id}
                style={{
                  fontFamily: "Inter, system-ui, sans-serif",
                  fontWeight: 900,
                  fontSize: `${subtitleStyle.fontSize}px`,
                  textTransform: "uppercase",
                  color: isHot
                    ? subtitleStyle.activeColor
                    : subtitleStyle.primaryColor,
                  backgroundColor:
                    subtitleStyle.preset === "boxed"
                      ? isSpeaking
                        ? subtitleStyle.activeColor
                        : subtitleStyle.bgColor
                      : "transparent",
                  ...(subtitleStyle.preset === "boxed" && isSpeaking
                    ? { color: "#09090b" }
                    : {}),
                  padding: subtitleStyle.preset === "boxed" ? "4px 12px" : "0px",
                  borderRadius: "10px",
                  transform: isSpeaking ? "scale(1.12)" : "scale(1)",
                  textShadow:
                    subtitleStyle.preset === "boxed"
                      ? "none"
                      : subtitleStyle.preset === "neon"
                      ? `0 0 18px ${isHot ? subtitleStyle.activeColor : "#38bdf8"}, 0 3px 0 #000`
                      : "0 4px 0 #000, -3px -3px 0 #000, 3px -3px 0 #000, -3px 3px 0 #000, 3px 3px 0 #000, 0 10px 20px rgba(0,0,0,0.85)",
                }}
              >
                {item.word}
              </span>
            );
          })}
        </div>
      )}
    </AbsoluteFill>
  );
};
