/**
 * Pre-rendered crisp pixel-art sprites for Orbit Drift.
 * Uses offscreen canvases with imageSmoothingEnabled = false.
 */

function makePixelCanvas(grid: string[], palette: Record<string, string>, scale = 2): HTMLCanvasElement {
  const h = grid.length;
  const w = grid[0]?.length ?? 0;
  const c = document.createElement("canvas");
  c.width = w * scale;
  c.height = h * scale;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < h; y++) {
    const row = grid[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      const color = palette[ch];
      if (color) {
        ctx.fillStyle = color;
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }
  }
  return c;
}

let cachedShip: HTMLCanvasElement | null = null;
let cachedRelic: HTMLCanvasElement | null = null;
let cachedBeacon: HTMLCanvasElement | null = null;
let cachedThruster: HTMLCanvasElement | null = null;

/** 16x14 pixel-art spacecraft pointing right (+X) */
export function getPixelShip(): HTMLCanvasElement {
  if (cachedShip) return cachedShip;
  const grid = [
    "................",
    "......oo........",
    ".....oWWo.......",
    "....oWWWWo......",
    "..ooWWWWCCoo....",
    ".oBBWWWWCCCCoo..",
    "oRBBWWWWWWWWCCCo",
    "oRBBWWWWWWWWCCCo",
    ".oBBWWWWCCCCoo..",
    "..ooWWWWCCoo....",
    "....oWWWWo......",
    ".....oWWo.......",
    "......oo........",
    "................",
  ];
  cachedShip = makePixelCanvas(
    grid,
    {
      o: "#0f172a",
      W: "#e2e8f0",
      B: "#38bdf8",
      C: "#22d3ee",
      R: "#f97316",
    },
    2
  );
  return cachedShip;
}

/** 12x12 pixel-art energy coin / relic */
export function getPixelRelic(): HTMLCanvasElement {
  if (cachedRelic) return cachedRelic;
  const grid = [
    "....oooo....",
    "..ooYYYYoo..",
    ".oYYWWWWYYo.",
    ".oYWGGGGWYo.",
    "oYWGYYYYGWYo",
    "oYWGYYYYGWYo",
    "oYWGYYYYGWYo",
    "oYWGYYYYGWYo",
    ".oYWGGGGWYo.",
    ".oYYWWWWYYo.",
    "..ooYYYYoo..",
    "....oooo....",
  ];
  cachedRelic = makePixelCanvas(
    grid,
    {
      o: "#451a03",
      Y: "#facc15",
      W: "#fef08a",
      G: "#f59e0b",
    },
    2
  );
  return cachedRelic;
}

/** 16x12 pixel-art RCS exhaust plume (points left, drawn behind the ship). */
export function getPixelThruster(): HTMLCanvasElement {
  if (cachedThruster) return cachedThruster;

  const grid = [
    "........",
    "....oooo",
    "..oYWWYo",
    ".oYWWWWo",
    "..oYYoo.",
    "........",
  ];
  cachedThruster = makePixelCanvas(
    grid,
    {
      o: "#0c4a6e",
      Y: "#fbbf24",
      W: "#fef9c3",
    },
    2
  );
  return cachedThruster;
}

/** 16x16 pixel-art hyper-beacon */
export function getPixelBeacon(): HTMLCanvasElement {
  if (cachedBeacon) return cachedBeacon;
  const grid = [
    "......oooo......",
    "....ooCCCCoo....",
    "...oCCWWWWCCo...",
    "..oCW......WCo..",
    ".oCW..oooo..WCo.",
    ".oC..oBBBBoo.Co.",
    "oC..oBWWWWBo..Co",
    "oC..oBWWWWBo..Co",
    "oC..oBWWWWBo..Co",
    "oC..oBWWWWBo..Co",
    ".oC..ooBBBBo.Co.",
    ".oCW..oooo..WCo.",
    "..oCW......WCo..",
    "...oCCWWWWCCo...",
    "....ooCCCCoo....",
    "......oooo......",
  ];
  cachedBeacon = makePixelCanvas(
    grid,
    {
      o: "#083344",
      C: "#22d3ee",
      W: "#ecfeff",
      B: "#06b6d4",
    },
    3
  );
  return cachedBeacon;
}
