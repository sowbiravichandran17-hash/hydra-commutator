export const CONFIG = {
  gridSize: 48,
  maxDeltaTime: 0.05, // Clamp dt to 50ms to prevent simulation jumps on tab switch
  colors: {
    background: "#070b12",
    gridLine: "rgba(56, 189, 248, 0.06)",
    axisLine: "rgba(56, 189, 248, 0.14)",
    corePrimary: "#38bdf8",
    coreSecondary: "#34d399",
    coreGlow: "rgba(56, 189, 248, 0.22)",
    ring: "rgba(226, 236, 248, 0.22)",
    textMuted: "#7f97b4",
  },
  core: {
    nodes: 6,
    baseRadius: 72,
    nodeRadius: 8,
    rotationSpeed: 0.55,
  },
};
