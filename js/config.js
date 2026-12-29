export const CONFIG = {
  gridSize: 48,
  maxDeltaTime: 0.05, // Clamp dt to 50ms to prevent simulation jumps on tab switch
  colors: {
    // Delta terrain & banks
    terrainBase: "#16201c",
    terrainMid: "#1e2c25",
    islandBase: "#24352b",
    islandHighlight: "#314738",
    moss: "#3f5f42",
    sandBank: "#6e654d",

    // Interconnected water channels
    waterBed: "#08222e",
    waterDeep: "#0d3b4c",
    waterMid: "#176078",
    waterLight: "#2889a3",
    waterFoam: "rgba(186, 240, 247, 0.42)",
    waterRipple: "rgba(142, 232, 245, 0.28)",

    // Stone aqueduct masonry
    stoneDark: "#383f45",
    stoneMid: "#535d64",
    stoneLight: "#7c8890",

    // Brass & iron mechanical structures
    ironDark: "#2a3036",
    brassDark: "#6e4c23",
    brassMid: "#b58240",
    brassLight: "#e0b36a",

    // Core & HUD accents
    corePrimary: "#38bdf8",
    coreSecondary: "#34d399",
    coreGlow: "rgba(56, 210, 224, 0.28)",
    ring: "rgba(224, 179, 106, 0.55)",
    textMuted: "#7f97b4",
  },
  core: {
    nodes: 6,
    baseRadius: 56,
    nodeRadius: 7,
    rotationSpeed: 0.55,
  },
};
