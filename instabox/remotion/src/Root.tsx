import React from "react";
import { Composition } from "remotion";
import { AutoClipComposition } from "./AutoClipComposition";
import { AutoClipCompositionProps } from "./types";

const defaultProps: AutoClipCompositionProps = {
  videoSources: [],
  durationInFrames: 900,
  words: [],
  cuts: [{ id: "c0", start: 0, end: 30, activePov: 0, speed: 1 }],
  layout: {
    preset: "blur-fit",
    blurBackground: true,
    layers: [
      {
        visible: true,
        x: 0,
        y: 0,
        widthPct: 100,
        heightPct: 56,
        scale: 1,
        innerPanX: 0,
        innerPanY: 0,
        borderRadius: 0,
        borderWidth: 0,
        borderColor: "#ffffff",
        zIndex: 10,
      },
    ],
  },
  hook: {
    enabled: false,
    text: "",
    povBadge: "",
    durationMode: "3s",
    x: 50,
    y: 16,
    fontSize: 48,
    textColor: "#ffffff",
    highlightColor: "#facc15",
    bgColor: "#000000",
    bgOpacity: 0.7,
    borderRadius: 16,
  },
  subtitleStyle: {
    enabled: true,
    preset: "hormozi",
    y: 75,
    fontSize: 56,
    wordsPerLine: 3,
    primaryColor: "#ffffff",
    activeColor: "#facc15",
    bgColor: "#18181b",
  },
  audioMix: {
    povVolumes: [1, 0, 0],
    syncNudgeSec: [0, 0, 0],
    bgmFile: "",
    bgmVolume: 0.12,
  },
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="AutoClipVertical"
        component={AutoClipComposition}
        durationInFrames={900}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={defaultProps}
      />
      <Composition
        id="AutoClipLandscape"
        component={AutoClipComposition}
        durationInFrames={900}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={defaultProps}
      />
    </>
  );
};
