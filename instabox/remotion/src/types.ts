export interface WordItem {
  id: string;
  word: string;
  start: number;
  end: number;
  highlight?: boolean;
}

export interface CutSegment {
  id: string;
  start: number;
  end: number;
  activePov: number;
  speed: number;
  zoomPunch?: boolean;
}

export interface LayerTransform {
  visible: boolean;
  x: number;        // -50 to 50 (% offset)
  y: number;        // -50 to 50 (% offset)
  widthPct: number; // 20 to 100 (% of canvas width)
  heightPct: number;// 20 to 100 (% of canvas height)
  scale: number;    // 0.5 to 3.0 (inner video zoom)
  innerPanX: number;// -50 to 50 (crop pan inside box)
  innerPanY: number;// -50 to 50
  borderRadius: number;
  borderWidth: number;
  borderColor: string;
  zIndex: number;
}

export interface LayoutConfig {
  preset: "blur-fit" | "single-crop" | "split-vertical" | "side-by-side" | "pip-corner" | "auto-switch";
  blurBackground: boolean;
  layers: LayerTransform[]; // Index 0 = POV 1, Index 1 = POV 2, Index 2 = POV 3
}

export interface HookConfig {
  enabled: boolean;
  text: string;
  povBadge: string;
  durationMode: "3s" | "5s" | "always";
  x: number; // % from left (50 = center)
  y: number; // % from top
  fontSize: number;
  textColor: string;
  highlightColor: string;
  bgColor: string;
  bgOpacity: number;
  borderRadius: number;
}

export interface SubtitleStyleConfig {
  enabled: boolean;
  preset: "hormozi" | "boxed" | "minimal" | "neon";
  y: number; // % from top
  fontSize: number;
  wordsPerLine: number;
  primaryColor: string;
  activeColor: string;
  bgColor: string;
}

export interface AudioMixConfig {
  povVolumes: number[]; // e.g. [1.0, 0.0, 0.0] to prevent echo
  syncNudgeSec: number[]; // e.g. [0, 0.05, -0.1]
  bgmFile: string;
  bgmVolume: number;
}

export interface AutoClipCompositionProps {
  videoSources: string[];
  durationInFrames: number;
  words: WordItem[];
  cuts: CutSegment[];
  layout: LayoutConfig;
  hook: HookConfig;
  subtitleStyle: SubtitleStyleConfig;
  audioMix: AudioMixConfig;
}
