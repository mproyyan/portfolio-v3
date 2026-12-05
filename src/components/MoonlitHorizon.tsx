import { useEffect, useRef } from 'react';
import { SCENE_BRIGHTNESS } from '../config/sceneBrightness';

export interface SceneState {
  progress: number;
  stage1: number;
  stage2: number;
  active: boolean;
}

declare global {
  interface Window {
    __sceneState?: SceneState;
  }
}

const RIDGE_RAMP = ' .,:;i1t';
const HORIZON_RAMP = ' .,-~:;=+*#';
const FIELD_RAMP = ' .,:;i1tfjrxnuvcz*#MW&8%B@';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Deterministic integer hash in [0, 1) for breaking up repeated glyph runs. */
function hash2d(ix: number, iy: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function quadPoint(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  t: number
): [number, number] {
  const mt = 1 - t;
  return [
    mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0],
    mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1],
  ];
}

function quadSlope(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  t: number
): [number, number] {
  const dx = 2 * (1 - t) * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
  const dy = 2 * (1 - t) * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
  return [dx, dy];
}

// Precompute quantized palette: [moonLevel 0..3][alphaLevel 0..15]
// Blends neutral silver (228,228,231) toward cool moonlight (208,224,250)
const MOON_LEVELS = 4;
const ALPHA_LEVELS = 16;
const HB = SCENE_BRIGHTNESS.horizon;
const PALETTE: string[][] = Array.from({ length: MOON_LEVELS }, (_, mIdx) => {
  const m = mIdx / (MOON_LEVELS - 1);
  const r = Math.round(228 - m * 20);
  const g = Math.round(228 - m * 4);
  const b = Math.round(231 + m * 19);
  const minA = clamp(HB.paletteMinAlpha * HB.globalMultiplier, 0, 1);
  const maxA = clamp(HB.paletteMaxAlpha * HB.globalMultiplier, 0, 1);
  return Array.from({ length: ALPHA_LEVELS }, (__, aIdx) => {
    const a = clamp(minA + (aIdx / (ALPHA_LEVELS - 1)) * (maxA - minA), 0, 1);
    return `rgba(${r},${g},${b},${a.toFixed(2)})`;
  });
});

function pickStyle(moonFactor: number, alphaNorm: number): string {
  const mIdx = clamp(Math.round(moonFactor * (MOON_LEVELS - 1)), 0, MOON_LEVELS - 1);
  const aIdx = clamp(Math.round(alphaNorm * (ALPHA_LEVELS - 1)), 0, ALPHA_LEVELS - 1);
  return PALETTE[mIdx][aIdx];
}

// --- Deterministic Botanical Scene Data (precomputed once at module load) ---

type TreeKind = 'broadleaf' | 'pine' | 'windswept';

interface HorizonTree {
  u: number; // horizontal position 0..1
  heightRatio: number; // tree height as fraction of viewport h (0.055..0.145)
  widthRatio: number; // crown radius scale
  depth: 'far' | 'mid';
  kind: TreeKind;
  lean: number; // -1..1
  seed: number;
}

const RAW_HORIZON_TREES: HorizonTree[] = [
  // Left flank (u ≈ 0.12..0.435) — varied far & mid silhouettes
  { u: 0.12, heightRatio: 0.092, widthRatio: 0.86, depth: 'far', kind: 'pine', lean: 0.08, seed: 5 },
  { u: 0.165, heightRatio: 0.128, widthRatio: 1.05, depth: 'mid', kind: 'broadleaf', lean: 0.15, seed: 11 },
  { u: 0.215, heightRatio: 0.082, widthRatio: 0.85, depth: 'far', kind: 'pine', lean: -0.05, seed: 23 },
  { u: 0.24, heightRatio: 0.068, widthRatio: 0.88, depth: 'far', kind: 'broadleaf', lean: -0.14, seed: 29 },
  { u: 0.265, heightRatio: 0.118, widthRatio: 1.12, depth: 'mid', kind: 'windswept', lean: 0.45, seed: 37 },
  { u: 0.315, heightRatio: 0.072, widthRatio: 0.9, depth: 'far', kind: 'broadleaf', lean: -0.12, seed: 43 },
  { u: 0.36, heightRatio: 0.095, widthRatio: 0.88, depth: 'mid', kind: 'pine', lean: 0.04, seed: 59 },
  { u: 0.405, heightRatio: 0.058, widthRatio: 0.8, depth: 'far', kind: 'broadleaf', lean: 0.18, seed: 67 },
  { u: 0.435, heightRatio: 0.056, widthRatio: 0.76, depth: 'far', kind: 'pine', lean: 0.05, seed: 71 },
  // Right flank (u ≈ 0.565..0.855) — open central valley beneath moon at 0.445..0.555
  { u: 0.565, heightRatio: 0.06, widthRatio: 0.84, depth: 'far', kind: 'windswept', lean: -0.22, seed: 79 },
  { u: 0.595, heightRatio: 0.062, widthRatio: 0.82, depth: 'far', kind: 'pine', lean: -0.05, seed: 73 },
  { u: 0.64, heightRatio: 0.108, widthRatio: 1.08, depth: 'mid', kind: 'windswept', lean: -0.42, seed: 89 },
  { u: 0.695, heightRatio: 0.076, widthRatio: 0.92, depth: 'far', kind: 'broadleaf', lean: 0.08, seed: 97 },
  { u: 0.72, heightRatio: 0.102, widthRatio: 0.88, depth: 'mid', kind: 'pine', lean: -0.06, seed: 103 },
  { u: 0.75, heightRatio: 0.136, widthRatio: 1.1, depth: 'mid', kind: 'broadleaf', lean: -0.1, seed: 109 },
  { u: 0.81, heightRatio: 0.098, widthRatio: 0.9, depth: 'far', kind: 'pine', lean: 0.06, seed: 127 },
  { u: 0.855, heightRatio: 0.115, widthRatio: 1.0, depth: 'mid', kind: 'windswept', lean: -0.3, seed: 139 },
];

// Sort 'far' trees first so 'mid' trees cleanly overlap in front
const HORIZON_TREES: HorizonTree[] = [...RAW_HORIZON_TREES].sort((a, b) =>
  a.depth === b.depth ? a.u - b.u : a.depth === 'far' ? -1 : 1
);

type GrassClass = 'short' | 'medium' | 'tall';

interface GrassTuft {
  kind: 'grass';
  u: number;
  p: number; // depth 0.16..0.91
  grassClass: GrassClass;
  heightScale: number;
  blades: number;
  lean: number;
  hasPlume: boolean;
  seed: number;
}

type FlowerKind = 'blossom' | 'spike' | 'bell';
type FlowerTint = 'silver' | 'moonblue' | 'ivory';

interface MeadowFlower {
  kind: 'flower';
  u: number;
  p: number; // depth 0.24..0.89
  flowerKind: FlowerKind;
  tint: FlowerTint;
  stemScale: number;
  lean: number;
  seed: number;
}

type MeadowFloraItem = GrassTuft | MeadowFlower;

const GRASS_TUFTS: GrassTuft[] = Array.from({ length: 26 }, (_, idx) => {
  const h1 = hash2d(idx * 13 + 5, idx * 7 + 19);
  const h2 = hash2d(idx * 29 + 11, idx * 17 + 31);
  const h3 = hash2d(idx * 41 + 3, idx * 23 + 47);
  const h4 = hash2d(idx * 53 + 7, idx * 37 + 61);

  // Distribute depth across mid/foreground so varied heights read cleanly without crowding
  const p = 0.2 + Math.pow(idx / 25, 0.85) * 0.7 + (h1 - 0.5) * 0.03;
  const clampedP = clamp(p, 0.2, 0.9);

  // Golden-ratio horizontal spread across 0.04..0.96
  const u = clamp(0.05 + ((idx * 0.6180339887) % 1) * 0.9 + (h2 - 0.5) * 0.04, 0.04, 0.96);

  let grassClass: GrassClass;
  let heightScale: number;
  let blades: number;
  let hasPlume = false;

  if (h3 < 0.45) {
    grassClass = 'short';
    heightScale = 0.7 + h4 * 0.5;
    blades = 3 + (idx % 2);
  } else if (h3 < 0.8) {
    grassClass = 'medium';
    heightScale = 1.65 + h4 * 0.95;
    blades = 3 + (idx % 3);
  } else {
    grassClass = 'tall';
    heightScale = 3.25 + h4 * 1.55;
    blades = 3 + (idx % 2);
    hasPlume = h1 > 0.3;
  }

  return {
    kind: 'grass',
    u,
    p: clampedP,
    grassClass,
    heightScale,
    blades,
    lean: (h2 - 0.5) * 0.9,
    hasPlume,
    seed: idx + 1,
  };
});

// 8 well-spaced wildflower accents across the meadow
const RAW_FLOWERS: Array<{ u: number; p: number; fk: FlowerKind; tint: FlowerTint; scale: number }> = [
  { u: 0.26, p: 0.3, fk: 'spike', tint: 'moonblue', scale: 1.1 },
  { u: 0.72, p: 0.34, fk: 'blossom', tint: 'silver', scale: 1.05 },
  { u: 0.17, p: 0.48, fk: 'blossom', tint: 'ivory', scale: 1.15 },
  { u: 0.58, p: 0.52, fk: 'bell', tint: 'moonblue', scale: 1.15 },
  { u: 0.38, p: 0.64, fk: 'blossom', tint: 'moonblue', scale: 1.25 },
  { u: 0.81, p: 0.68, fk: 'spike', tint: 'ivory', scale: 1.3 },
  { u: 0.22, p: 0.8, fk: 'bell', tint: 'silver', scale: 1.2 },
  { u: 0.66, p: 0.85, fk: 'blossom', tint: 'silver', scale: 1.25 },
];

const MEADOW_FLOWERS: MeadowFlower[] = RAW_FLOWERS.map((f, idx) => ({
  kind: 'flower',
  u: f.u,
  p: f.p,
  flowerKind: f.fk,
  tint: f.tint,
  stemScale: f.scale,
  lean: (hash2d(idx * 17 + 9, idx * 31 + 3) - 0.5) * 0.7,
  seed: idx + 200,
}));

// Merged back-to-front painter's order so nearer grass & flowers overlap farther ones naturally
const MEADOW_FLORA: MeadowFloraItem[] = [...GRASS_TUFTS, ...MEADOW_FLOWERS].sort(
  (a, b) => a.p - b.p
);

// --- ASCII Botanical Renderers ---

function drawDistantTree(
  ctx: CanvasRenderingContext2D,
  tree: HorizonTree,
  w: number,
  h: number,
  horizonY: number,
  tSec: number,
  growth: number
) {
  if (growth <= 0.01) return;

  const isMid = tree.depth === 'mid';
  const baseX = tree.u * w;
  const baseY = horizonY + (isMid ? 2 : 0);
  const treeH = clamp(h * tree.heightRatio, isMid ? 44 : 28, isMid ? 128 : 88);
  const fontSize = isMid ? 7.6 : 6.2;
  const cellW = fontSize * 0.64;
  const cellH = fontSize * 1.08;
  const growTopY = baseY - treeH * growth;

  // Moon sits at u = 0.5; rim-light faces toward center
  const moonSideDir = tree.u < 0.5 ? 1 : -1;
  const sway = Math.sin(tSec * 0.55 + tree.seed * 0.7) * (isMid ? 1.8 : 1.0);
  const baseAlpha = isMid ? HB.treesMidBaseAlpha : HB.treesFarBaseAlpha;
  const maxTreeAlpha = isMid ? HB.treesMidMaxAlpha : HB.treesFarMaxAlpha;
  const moonCenterBoost = Math.exp(-Math.pow((tree.u - 0.5) / 0.28, 2)) * 0.35;

  ctx.font = `${fontSize.toFixed(1)}px "IBM Plex Mono", ui-monospace, monospace`;
  ctx.textBaseline = 'top';

  const stampCell = (
    gx: number,
    gy: number,
    ch: string,
    bright: number,
    rimBias: number,
    occlude: boolean
  ) => {
    if (gx < -12 || gx > w + 12 || gy < growTopY) return;
    const edgeFade = growth >= 0.999 ? 1 : clamp((gy - growTopY) / (cellH * 1.6), 0, 1);
    if (edgeFade <= 0.02) return;
    if (occlude) {
      const occAlpha = (isMid ? 0.78 : 0.68) * edgeFade;
      ctx.fillStyle = `rgba(5, 5, 5, ${occAlpha.toFixed(2)})`;
      ctx.fillRect(gx - 0.5, gy - 0.5, cellW + 1.5, cellH + 1);
    }
    const alphaNorm = clamp(
      (bright * baseAlpha + rimBias * HB.treesMoonRimBoost) * edgeFade,
      0.04,
      maxTreeAlpha
    );
    const moonFactor = clamp(moonCenterBoost + rimBias * 0.65, 0, 1);
    ctx.fillStyle = pickStyle(moonFactor, alphaNorm);
    ctx.fillText(ch, gx, gy);
  };

  if (tree.kind === 'pine') {
    // Tapered conifer spire with visible trunk stub at base
    const trunkBaseH = treeH * 0.2;
    const crownStartY = baseY - trunkBaseH;
    const crownH = treeH - trunkBaseH;
    const maxRadius = Math.max(10, treeH * 0.27 * tree.widthRatio);

    // Short trunk stub + subtle root base
    const trunkRows = Math.max(2, Math.round(trunkBaseH / cellH));
    for (let r = 0; r <= trunkRows; r++) {
      const ty = baseY - r * cellH;
      const tx = baseX + (r / Math.max(1, trunkRows)) * tree.lean * 2;
      stampCell(tx - cellW * 0.5, ty - cellH, '|', 0.78, 0.2, true);
      if (isMid && r === 0) {
        stampCell(tx - cellW * 1.2, ty - cellH, '/', 0.48, 0, false);
        stampCell(tx + cellW * 0.2, ty - cellH, '\\', 0.48, 0.25, false);
      }
    }

    // Tiered jagged pine boughs tapering to spire
    const rows = Math.max(6, Math.round(crownH / cellH));
    for (let r = 0; r < rows; r++) {
      const frac = r / Math.max(1, rows - 1); // 0 bottom of crown -> 1 spire tip
      const py = crownStartY - r * cellH;
      const tierWave = 0.72 + 0.28 * Math.sin(frac * Math.PI * 5.2);
      const halfW = maxRadius * (1 - Math.pow(frac, 0.92)) * tierWave;
      const rowCenterX = baseX + tree.lean * (3 + frac * 5) + sway * Math.pow(frac, 1.3);

      if (frac > 0.92 || halfW < cellW * 0.65) {
        stampCell(rowCenterX - cellW * 0.5, py - cellH, frac > 0.95 ? '^' : 'i', 0.85, 0.5, true);
        continue;
      }

      const cols = Math.max(1, Math.round((halfW * 2) / cellW));
      for (let c = 0; c <= cols; c++) {
        const uCol = cols === 0 ? 0 : (c / cols) * 2 - 1; // -1..1
        const px = rowCenterX + uCol * halfW;
        const hNoise = hash2d(c + tree.seed, r * 3 + tree.seed);
        const edgeDist = Math.abs(uCol);

        // Leave lacy gaps near bough edges so it reads like pine needles, not a solid triangle
        if (edgeDist > 0.78 && hNoise > 0.68) continue;

        let ch: string;
        if (edgeDist < 0.2) {
          ch = hNoise > 0.5 ? '#' : 'M';
        } else if (edgeDist < 0.65) {
          ch = hNoise > 0.55 ? '*' : hNoise > 0.25 ? '%' : 't';
        } else {
          ch = uCol < 0 ? '/' : '\\';
          if (hNoise > 0.55) ch = ';';
        }

        const facingMoon = clamp(uCol * moonSideDir * 0.5 + 0.5, 0, 1);
        const bright = (1 - edgeDist * 0.38) * (0.68 + hNoise * 0.32);
        stampCell(px - cellW * 0.5, py - cellH, ch, bright, facingMoon, edgeDist < 0.75);
      }
    }
    return;
  }

  // Broadleaf / Windswept: clear vertical trunk + Y-forks + multi-lobe lacy crown with sky underneath
  const isWindswept = tree.kind === 'windswept';
  const trunkTopFrac = isWindswept ? 0.56 : 0.48;
  const trunkH = treeH * trunkTopFrac;
  const trunkTopX = baseX + tree.lean * (isWindswept ? 14 : 6) + sway * 0.35;
  const trunkTopY = baseY - trunkH;

  // 1. Trunk (with slight organic curve)
  const trunkSteps = Math.max(4, Math.round(trunkH / (cellH * 0.82)));
  for (let i = 0; i <= trunkSteps; i++) {
    const t = i / trunkSteps;
    const [tx, ty] = quadPoint(
      [baseX, baseY],
      [baseX + tree.lean * 2, baseY - trunkH * 0.5],
      [trunkTopX, trunkTopY],
      t
    );
    const ch = t < 0.25 && isMid ? 'M' : Math.abs(tree.lean) > 0.28 && t > 0.45 ? (tree.lean > 0 ? '/' : '\\') : '|';
    stampCell(tx - cellW * 0.5, ty - cellH, ch, 0.88 - t * 0.1, 0.35, true);
    if (isMid && t < 0.18) {
      stampCell(tx - cellW * 1.15, ty - cellH, '.', 0.45, 0.1, false);
      stampCell(tx + cellW * 0.25, ty - cellH, '.', 0.45, 0.3, false);
    }
  }

  // 2. Short Y-fork branches rising from trunk top into crown lobes
  const forkSpread = Math.max(8, treeH * 0.22 * tree.widthRatio);
  const forks: Array<{ dx: number; dy: number; ch: string }> = isWindswept
    ? [
        { dx: -forkSpread * 0.45, dy: -treeH * 0.16, ch: '\\' },
        { dx: forkSpread * 0.85 * Math.sign(tree.lean || 1), dy: -treeH * 0.18, ch: tree.lean >= 0 ? '/' : '\\' },
      ]
    : [
        { dx: -forkSpread * 0.65, dy: -treeH * 0.16, ch: '\\' },
        { dx: forkSpread * 0.65, dy: -treeH * 0.17, ch: '/' },
      ];

  forks.forEach((fk) => {
    const bSteps = 3;
    for (let s = 1; s <= bSteps; s++) {
      const bt = s / bSteps;
      const bx = trunkTopX + fk.dx * bt + sway * 0.5 * bt;
      const by = trunkTopY + fk.dy * bt;
      stampCell(bx - cellW * 0.5, by - cellH, s === 1 ? 'v' : fk.ch, 0.72, 0.3, true);
    }
  });

  // 3. Multi-lobe canopy pads (positioned cleanly above trunk base leaving negative sky space under crown)
  const crownCenterY = baseY - treeH * 0.68;
  const rxBase = Math.max(12, treeH * 0.34 * tree.widthRatio);
  const ryBase = Math.max(7, treeH * 0.17);
  const windShift = isWindswept ? Math.sign(tree.lean || 1) * rxBase * 0.38 : 0;

  const lobes: Array<{ ox: number; oy: number; rx: number; ry: number }> = isWindswept
    ? [
        { ox: -rxBase * 0.35 + windShift * 0.5, oy: ryBase * 0.18, rx: rxBase * 0.75, ry: ryBase * 0.85 },
        { ox: windShift * 0.85, oy: -ryBase * 0.48, rx: rxBase * 0.95, ry: ryBase * 0.95 },
        { ox: rxBase * 0.62 * Math.sign(tree.lean || 1) + windShift * 0.4, oy: -ryBase * 0.08, rx: rxBase * 0.7, ry: ryBase * 0.72 },
      ]
    : [
        { ox: -rxBase * 0.58, oy: ryBase * 0.2, rx: rxBase * 0.68, ry: ryBase * 0.82 },
        { ox: rxBase * 0.56, oy: ryBase * 0.18, rx: rxBase * 0.66, ry: ryBase * 0.8 },
        { ox: 0, oy: -ryBase * 0.45, rx: rxBase * 0.84, ry: ryBase * 0.95 },
        { ox: tree.lean * rxBase * 0.45, oy: -ryBase * 0.1, rx: rxBase * 0.65, ry: ryBase * 0.75 },
      ];

  const minY = crownCenterY - ryBase * 1.6;
  const maxY = baseY - trunkH * 0.72; // guarantees open sky beneath crown along trunk
  const minX = trunkTopX - rxBase * 1.45 + windShift * 0.5;
  const maxX = trunkTopX + rxBase * 1.45 + windShift * 0.5;

  let gyIdx = 0;
  for (let cy = minY; cy <= maxY; cy += cellH, gyIdx++) {
    let gxIdx = 0;
    for (let cx = minX; cx <= maxX; cx += cellW, gxIdx++) {
      let bestDist = 99;
      for (let l = 0; l < lobes.length; l++) {
        const lb = lobes[l];
        const lx = trunkTopX + lb.ox + sway * 0.75;
        const ly = crownCenterY + lb.oy;
        const dx = (cx - lx) / lb.rx;
        const dy = (cy - ly) / lb.ry;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestDist) bestDist = d2;
      }

      if (bestDist > 1.0) continue;

      const hNoise = hash2d(gxIdx + tree.seed * 7, gyIdx + tree.seed * 13);
      // Lacy edge falloff
      if (bestDist > 0.65 && hNoise > (1 - bestDist) * 2.5 + 0.18) continue;

      const coreStrength = 1 - Math.sqrt(bestDist);
      let ch: string;
      if (coreStrength > 0.52) {
        ch = hNoise > 0.66 ? '@' : hNoise > 0.34 ? '#' : hNoise > 0.16 ? 'M' : '&';
      } else if (coreStrength > 0.24) {
        ch = hNoise > 0.6 ? '*' : hNoise > 0.3 ? 'W' : ';';
      } else {
        ch = hNoise > 0.62 ? ':' : hNoise > 0.3 ? ',' : '.';
      }

      const relX = (cx - trunkTopX) / rxBase;
      const facingMoon = clamp(relX * moonSideDir * 0.55 + 0.5, 0, 1);
      const bright = (0.48 + coreStrength * 0.52) * (0.78 + hNoise * 0.22);
      stampCell(cx - cellW * 0.5, cy - cellH, ch, bright, facingMoon, coreStrength > 0.32);
    }
  }
}

function drawGrassTuft(
  ctx: CanvasRenderingContext2D,
  tuft: GrassTuft,
  w: number,
  horizonY: number,
  fieldHeight: number,
  tSec: number,
  reducedMotion: boolean,
  growth: number
) {
  if (growth <= 0.01) return;

  const p = tuft.p;
  const baseY = horizonY + Math.pow(p, 1.38) * fieldHeight;
  const baseX = tuft.u * w;
  const isNarrow = w < 640;

  // Perspective scale: taller & thicker toward foreground
  const perspScale = 0.28 + Math.pow(p, 1.15) * 0.95;
  const maxBladeH =
    (isNarrow ? 12 : 16) * perspScale * tuft.heightScale * (tuft.grassClass === 'tall' ? 1.12 : 1.0);
  const fontSize = 5.4 + Math.pow(p, 1.15) * 5.6;
  const stepDist = fontSize * 0.68;

  const corridorWidth = 0.14 + p * 0.26;
  const moonPath = Math.exp(-Math.pow((tuft.u - 0.5) / corridorWidth, 2));
  const sideFade = 1 - smoothstep(0.36, 0.52, Math.abs(tuft.u - 0.5)) * (1 - p * 0.78);

  const windBase = reducedMotion
    ? 0
    : (Math.sin(tSec * 1.15 + tuft.u * 5.2 + p * 4.0) * 0.7 +
        Math.cos(tSec * 1.9 + tuft.seed * 0.6) * 0.3) *
      (1.8 + p * 4.2) *
      (tuft.grassClass === 'tall' ? 1.45 : tuft.grassClass === 'medium' ? 1.1 : 0.7);

  ctx.font = `${fontSize.toFixed(1)}px "IBM Plex Mono", ui-monospace, monospace`;
  ctx.textBaseline = 'middle';

  for (let b = 0; b < tuft.blades; b++) {
    const frac = tuft.blades === 1 ? 0 : b / (tuft.blades - 1) - 0.5; // -0.5..0.5
    const hVar = hash2d(tuft.seed * 19 + b, b * 31 + 7);
    const bladeH = maxBladeH * (0.72 + (1 - Math.abs(frac) * 0.65) * 0.32 + hVar * 0.18);
    const spread = (frac * (5 + p * 14) * (tuft.grassClass === 'tall' ? 1.2 : 1.0)) + tuft.lean * bladeH * 0.28;
    const tipSway = windBase * (0.75 + hVar * 0.45);

    const p0: [number, number] = [baseX + frac * (2.5 + p * 4.5), baseY];
    const p1: [number, number] = [
      p0[0] + spread * 0.35 + tipSway * 0.35,
      baseY - bladeH * 0.58,
    ];
    const p2: [number, number] = [p0[0] + spread + tipSway, baseY - bladeH];

    const steps = Math.max(2, Math.min(11, Math.round(bladeH / stepDist)));
    const maxVisible = steps * growth;
    const visibleCount = Math.min(steps, Math.ceil(maxVisible));

    for (let s = 1; s <= visibleCount; s++) {
      const cellFade = clamp(maxVisible - (s - 1), 0, 1);
      if (cellFade <= 0.02) continue;

      const t = s / steps;
      const [bx, by] = quadPoint(p0, p1, p2, t);
      const [dx, dy] = quadSlope(p0, p1, p2, t);
      const slopeRatio = dx / Math.max(1, -dy);

      let ch: string;
      const showPlume = tuft.hasPlume && tuft.grassClass === 'tall' && growth > 0.84 && b === Math.floor(tuft.blades / 2);
      if (s === steps) {
        if (showPlume) {
          ch = '*';
        } else {
          ch = slopeRatio > 0.22 ? '~' : slopeRatio < -0.22 ? '`' : "'";
        }
      } else if (s === steps - 1 && showPlume) {
        ch = '#';
      } else if (slopeRatio > 0.28) {
        ch = '/';
      } else if (slopeRatio < -0.28) {
        ch = '\\';
      } else {
        ch = t > 0.72 ? ':' : '|';
      }

      // Brighter toward tips & near foreground, softly recessed in distance
      const tipBoost = 0.26 + t * 0.52;
      const tallBonus = tuft.grassClass === 'tall' ? 0.14 : tuft.grassClass === 'medium' ? 0.06 : 0;
      const depthFactor =
        HB.grassFarBrightness + (HB.grassNearBrightness - HB.grassFarBrightness) * Math.pow(p, 1.3);
      const alphaNorm = clamp(
        (tipBoost + tallBonus + moonPath * 0.28) * depthFactor * sideFade * cellFade,
        0.04,
        HB.grassMaxAlpha
      );
      ctx.fillStyle = pickStyle(clamp(moonPath * 0.9 + t * 0.15, 0, 1), alphaNorm);
      ctx.fillText(ch, bx - fontSize * 0.28, by);
    }
  }
}

function drawMeadowFlower(
  ctx: CanvasRenderingContext2D,
  flower: MeadowFlower,
  w: number,
  horizonY: number,
  fieldHeight: number,
  tSec: number,
  reducedMotion: boolean,
  growth: number
) {
  if (growth <= 0.01) return;

  const p = flower.p;
  const baseY = horizonY + Math.pow(p, 1.38) * fieldHeight;
  const baseX = flower.u * w;
  const isNarrow = w < 640;

  const perspScale = 0.32 + Math.pow(p, 1.12) * 0.95;
  const stemH = (isNarrow ? 15 : 21) * perspScale * flower.stemScale * (flower.flowerKind === 'spike' ? 1.25 : 1.0);
  const fontSize = 5.8 + Math.pow(p, 1.15) * 5.8;
  const stepDist = fontSize * 0.72;

  const wind = reducedMotion
    ? 0
    : Math.sin(tSec * 1.1 + flower.u * 6.0 + flower.seed * 0.4) * (1.8 + p * 3.8);

  const p0: [number, number] = [baseX, baseY];
  const p1: [number, number] = [baseX + flower.lean * 6 * perspScale + wind * 0.4, baseY - stemH * 0.55];
  const p2: [number, number] = [baseX + flower.lean * 12 * perspScale + wind, baseY - stemH];

  // Draw slender ASCII stem stacking upward from root
  ctx.font = `${(fontSize * 0.88).toFixed(1)}px "IBM Plex Mono", ui-monospace, monospace`;
  ctx.textBaseline = 'middle';

  const steps = Math.max(2, Math.min(8, Math.round(stemH / stepDist)));
  const stemProgress = clamp(growth / 0.72, 0, 1);
  const maxVisibleStem = (steps - 1) * stemProgress;
  const stemCount = Math.min(steps - 1, Math.ceil(maxVisibleStem));
  const depthCurve = Math.pow(p, 1.3);
  const stemAlphaNorm = clamp(
    HB.flowerStemFarAlpha + (HB.flowerStemNearAlpha - HB.flowerStemFarAlpha) * depthCurve,
    0.04,
    1
  );
  for (let s = 1; s <= stemCount; s++) {
    const cellFade = clamp(maxVisibleStem - (s - 1), 0, 1);
    if (cellFade <= 0.02) continue;
    const t = s / steps;
    const [sx, sy] = quadPoint(p0, p1, p2, t);
    const [dx, dy] = quadSlope(p0, p1, p2, t);
    const slope = dx / Math.max(1, -dy);
    const ch = slope > 0.25 ? '/' : slope < -0.25 ? '\\' : '|';
    ctx.fillStyle = pickStyle(0.35, clamp(stemAlphaNorm * cellFade, 0.04, 1));
    ctx.fillText(ch, sx - fontSize * 0.25, sy);
  }

  const bloomProgress = clamp((growth - 0.66) / 0.34, 0, 1);
  if (bloomProgress <= 0.01) return;
  const bloomEase = easeOutCubic(bloomProgress);

  // Blossom color palette (silver-white, pale moon-blue, whisper-warm ivory)
  const bloomRgb =
    flower.tint === 'moonblue'
      ? [205, 232, 255]
      : flower.tint === 'ivory'
        ? [254, 243, 199]
        : [244, 244, 250];
  const bloomAlpha = clamp(
    (HB.flowerBloomFarAlpha + (HB.flowerBloomNearAlpha - HB.flowerBloomFarAlpha) * depthCurve) *
      HB.globalMultiplier *
      bloomEase,
    0.02,
    1
  );

  // Subtle dark backdrop behind foreground blooms so they pop cleanly over grass
  if (p > 0.5) {
    ctx.fillStyle = `rgba(5, 5, 5, ${(0.65 * bloomEase).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(p2[0], p2[1], fontSize * 0.72, 0, Math.PI * 2);
    ctx.fill();
  }

  // Delicate soft moonlight bloom halo
  const glowR = 4.2 + p * 4.2;
  const glowAlpha = clamp(
    (HB.flowerGlowFarAlpha + (HB.flowerGlowNearAlpha - HB.flowerGlowFarAlpha) * depthCurve) *
      HB.globalMultiplier *
      bloomEase,
    0,
    1
  );
  const glow = ctx.createRadialGradient(p2[0], p2[1], 0, p2[0], p2[1], glowR);
  glow.addColorStop(0, `rgba(${bloomRgb[0]},${bloomRgb[1]},${bloomRgb[2]},${glowAlpha.toFixed(2)})`);
  glow.addColorStop(1, `rgba(${bloomRgb[0]},${bloomRgb[1]},${bloomRgb[2]},0)`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p2[0], p2[1], glowR, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = `${fontSize.toFixed(1)}px "IBM Plex Mono", ui-monospace, monospace`;
  ctx.fillStyle = `rgba(${bloomRgb[0]},${bloomRgb[1]},${bloomRgb[2]},${bloomAlpha.toFixed(2)})`;

  if (flower.flowerKind === 'spike') {
    // Tapered vertical lupine / lavender floret cluster growing bottom-up
    const spikeGlyphs = ['%', '*', '@', '*', '.'];
    const count = p > 0.52 ? 5 : 3;
    const visCount = Math.max(1, Math.ceil(count * bloomEase));
    for (let i = 0; i < visCount; i++) {
      const st = 0.58 + (i / Math.max(1, count - 1)) * 0.45;
      const [fx, fy] = quadPoint(p0, p1, p2, Math.min(1.06, st));
      const xOff = (i % 2 === 0 ? -1 : 1) * (p > 0.55 ? 1.4 : 0.7);
      ctx.fillText(spikeGlyphs[i % spikeGlyphs.length], fx + xOff - fontSize * 0.28, fy);
    }
    return;
  }

  if (flower.flowerKind === 'bell') {
    // Arching stem with 2-3 tiny hanging bright buds
    const dir = flower.lean >= 0 ? 1 : -1;
    const buds: Array<[number, number, string]> =
      p > 0.48
        ? [
            [0.72, 0, 'o'],
            [0.88, dir * 2.5, '*'],
            [1.0, dir * 4.5, 'o'],
          ]
        : [
            [0.82, 0, '*'],
            [1.0, dir * 2.5, '.'],
          ];
    const visBuds = Math.max(1, Math.ceil(buds.length * bloomEase));
    for (let i = 0; i < visBuds; i++) {
      const [bt, drop, ch] = buds[i];
      const [bx, by] = quadPoint(p0, p1, p2, bt);
      ctx.fillText(ch, bx + drop - fontSize * 0.25, by + 1.5);
    }
    return;
  }

  // 'blossom': starry ASCII bloom with optional radiating tiny petals in mid/foreground
  const [bx, by] = p2;
  ctx.fillText(p > 0.62 ? '@' : '*', bx - fontSize * 0.28, by);
  if (p > 0.45 && bloomEase > 0.35) {
    const petalAlpha = bloomAlpha * 0.72 * clamp((bloomEase - 0.35) / 0.65, 0, 1);
    ctx.fillStyle = `rgba(${bloomRgb[0]},${bloomRgb[1]},${bloomRgb[2]},${petalAlpha.toFixed(2)})`;
    const r = fontSize * 0.48;
    ctx.fillText('.', bx - r - fontSize * 0.22, by - r * 0.45);
    ctx.fillText('.', bx + r - fontSize * 0.22, by - r * 0.45);
    ctx.fillText(':', bx - fontSize * 0.22, by - r * 0.9);
    if (p > 0.66) {
      ctx.fillText('o', bx - r * 0.95 - fontSize * 0.22, by + r * 0.55);
      ctx.fillText('+', bx + r * 0.85 - fontSize * 0.22, by + r * 0.55);
    }
  }
}

export default function MoonlitHorizon() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = mq.matches;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };
    mq.addEventListener('change', onMotionChange);

    let rafId = 0;
    let running = false;
    let lastFrameTime = 0;

    const getSceneState = (): SceneState =>
      window.__sceneState ?? { progress: 0, stage1: 0, stage2: 0, active: false };

    const render = (now: number) => {
      const state = getSceneState();
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (state.progress <= 0.001 && !state.active) {
        if (w > 0 && h > 0) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, w, h);
        }
        running = false;
        rafId = 0;
        return;
      }

      rafId = window.requestAnimationFrame(render);

      const isSteady = state.progress >= 0.999;
      const frameInterval = isSteady ? 55 : 24;
      if (now - lastFrameTime < frameInterval) return;
      lastFrameTime = now;

      if (w === 0 || h === 0) return;

      const targetW = Math.floor(w * dpr);
      const targetH = Math.floor(h * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const stage1 = clamp(state.stage1, 0, 1);
      const stage2 = clamp(state.stage2, 0, 1);
      if (stage1 <= 0.001 && stage2 <= 0.001) return;

      const stage1Ease = easeOutCubic(stage1);
      const tSec = reducedMotion ? 0 : now * 0.001;
      const horizonY = h * 0.56;
      const bottomY = h * 0.94;
      const fieldHeight = Math.max(1, bottomY - horizonY);

      ctx.save();
      ctx.globalAlpha = 1;

      // 1. Horizon Moonlight Glow (Stage 1)
      if (stage1Ease > 0.01) {
        ctx.save();
        ctx.translate(w * 0.5, horizonY);
        ctx.scale(1.65, 0.48);
        const glowRadius = Math.max(220, w * 0.32);
        const halo = ctx.createRadialGradient(0, 0, glowRadius * 0.04, 0, 0, glowRadius);
        const hGlowCenter = clamp(HB.horizonGlowCenterAlpha * HB.globalMultiplier * stage1Ease, 0, 1);
        const hGlowMid = clamp(HB.horizonGlowMidAlpha * HB.globalMultiplier * stage1Ease, 0, 1);
        halo.addColorStop(0, `rgba(186, 230, 253, ${hGlowCenter.toFixed(3)})`);
        halo.addColorStop(0.5, `rgba(186, 230, 253, ${hGlowMid.toFixed(3)})`);
        halo.addColorStop(1, 'rgba(186, 230, 253, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, glowRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.textBaseline = 'top';

      // 2A. Soft, Low Distant Foothills growing bottom-up in late Stage 1 (0.60..1.0)
      const ridgeGrow = easeOutCubic(clamp((stage1 - 0.6) / 0.4, 0, 1));
      const ridgeTopY = h * 0.5;
      if (ridgeGrow > 0.01) {
        const ridgeColStep = Math.max(6.8, 6.8 * Math.max(1, w / 1440));
        const ridgeRowStep = 7.4;
        const ridgeGrowY = horizonY - (horizonY - ridgeTopY) * ridgeGrow;
        ctx.font = '6.2px "IBM Plex Mono", ui-monospace, monospace';

        let rowIdx = 0;
        for (let ry = ridgeTopY; ry < horizonY - 1; ry += ridgeRowStep, rowIdx++) {
          if (ry < ridgeGrowY) continue;
          const rowEdgeFade =
            ridgeGrow >= 0.999 ? 1 : clamp((ry - ridgeGrowY) / (ridgeRowStep * 1.4), 0, 1);
          if (rowEdgeFade <= 0.02) continue;

          const yNorm = clamp((ry - ridgeTopY) / Math.max(1, horizonY - ridgeTopY), 0, 1);
          let colIdx = 0;
          for (let rx = 0; rx < w; rx += ridgeColStep, colIdx++) {
            const u = rx / w;
            const valleyDip = 1 - 0.88 * Math.exp(-Math.pow((u - 0.5) / 0.17, 2));
            const flankLift = 0.22 + 0.78 * Math.pow(Math.min(1, Math.abs(u - 0.5) * 2.0), 1.2);

            const shape =
              0.55 +
              0.25 * Math.sin(u * 7.5 + 0.6) +
              0.14 * Math.cos(u * 17.0 - 1.1) +
              0.06 * Math.sin(u * 35.0 + 0.8);

            const ridgeHeight = clamp(shape * valleyDip * flankLift, 0.04, 1.0);
            const ridgeCrestY = horizonY - ridgeHeight * (horizonY - ridgeTopY);
            if (ry < ridgeCrestY) continue;

            const depthInRidge = clamp((ry - ridgeCrestY) / Math.max(6, horizonY - ridgeCrestY), 0, 1);
            const jitter = hash2d(colIdx + 17, rowIdx + 53);

            const density = (0.3 + depthInRidge * 0.48) * (0.6 + yNorm * 0.4);
            if (jitter > density + 0.22) continue;

            const rampPos = clamp(
              depthInRidge * 0.55 + yNorm * 0.25 + (jitter - 0.5) * 0.24,
              0.08,
              1
            );
            const charIdx = Math.min(RIDGE_RAMP.length - 1, Math.floor(rampPos * (RIDGE_RAMP.length - 1)));
            const ch = RIDGE_RAMP[charIdx];
            if (ch === ' ') continue;

            const alphaNorm = clamp(
              (0.01 + depthInRidge * 0.07 + yNorm * 0.04) * (HB.foothillsMaxAlpha / 0.12) * rowEdgeFade,
              0,
              HB.foothillsMaxAlpha
            );
            const moonGlow = Math.exp(-Math.pow((u - 0.5) / 0.26, 2)) * 0.5;
            ctx.fillStyle = pickStyle(moonGlow, alphaNorm);
            ctx.fillText(ch, rx, ry);
          }
        }
      }

      // 2B. Recognizable Distant Trees Along Horizon Flanks (Stage 2: growing bottom-up)
      if (stage2 > 0.001) {
        for (let i = 0; i < HORIZON_TREES.length; i++) {
          const tree = HORIZON_TREES[i];
          const delay = (tree.depth === 'far' ? 0.12 : 0) + hash2d(tree.seed, 23) * 0.16;
          const growth = easeOutCubic(clamp((stage2 - delay) / 0.68, 0, 1));
          if (growth > 0.01) {
            drawDistantTree(ctx, tree, w, h, horizonY, reducedMotion ? 0 : tSec, growth);
          }
        }
      }

      // 3A. Perspective-Foreshortened Moonlit Field Ground Plane (Stage 1: sweeping bottom -> horizon)
      const widthScale = Math.max(1, w / 1440);
      let fieldRow = 0;
      let y = horizonY;

      while (y <= bottomY) {
        const p = clamp((y - horizonY) / fieldHeight, 0, 1);
        const rowStep = 4.0 + Math.pow(p, 1.35) * 8.1;
        const colStep = (3.8 + Math.pow(p, 1.25) * 4.25) * widthScale;
        const fontSize = 5.2 + Math.pow(p, 1.2) * 5.0;

        ctx.font = `${fontSize.toFixed(1)}px "IBM Plex Mono", ui-monospace, monospace`;

        const worldZ = 1 / (0.06 + Math.pow(p, 1.35) * 0.94);
        const corridorWidth = 0.14 + p * 0.26;
        const isMistBand = p < 0.24;
        const ramp = isMistBand ? HORIZON_RAMP : FIELD_RAMP;

        let fieldCol = 0;
        for (let x = 0; x < w; x += colStep, fieldCol++) {
          const u = x / w;

          // Organic wavy sweep moving from bottom (p = 1) up toward horizon (p = 0)
          const front =
            1.15 - stage1Ease * 1.3 + Math.sin(u * 9) * 0.035 + Math.cos(u * 19) * 0.018;
          const rowGrowth = smoothstep(front, front + 0.16, p);
          if (rowGrowth <= 0.01) continue;

          // Organic wobble along the horizon edge so it never reads ruler-straight
          const horizonWobble =
            (Math.sin(u * 14.0 + 0.5) * 2.4 + Math.cos(u * 33.0 - 0.8) * 1.4) * (1 - smoothstep(0, 0.14, p));
          if (p < 0.04 && y < horizonY + Math.max(0, horizonWobble)) {
            continue;
          }

          const worldX = (u - 0.5) * (0.45 + worldZ * 0.85);
          const moonPath = Math.exp(-Math.pow((u - 0.5) / corridorWidth, 2));

          // Soft edge vignette near far horizon corners
          const sideFade = 1 - smoothstep(0.32, 0.52, Math.abs(u - 0.5)) * (1 - p * 0.72);

          // Layered horizontal undulating grass / ripple waves
          const swayPhase = tSec * 0.72;
          const waveA = Math.sin(worldZ * 1.15 - swayPhase * 0.65 + Math.sin(worldX * 0.9) * 1.35);
          const waveB = Math.cos(worldZ * 2.45 + worldX * 1.55 - swayPhase * 0.95) * 0.55;
          const waveC = Math.sin(worldX * 3.8 + worldZ * 4.2 + swayPhase * 0.4) * 0.25;
          const waveCombo = (waveA + waveB + waveC) / 1.8;

          const hNoise = hash2d(fieldCol + 101, fieldRow + 307);
          if (rowGrowth < 0.98 && hNoise > rowGrowth * 1.15) continue;

          const depthBright =
            HB.meadowFarBrightness +
            (HB.meadowNearBrightness - HB.meadowFarBrightness) * Math.pow(p, 1.35);
          let lum: number;
          if (p < 0.22) {
            const mistBlend = smoothstep(0.0, 0.22, p);
            const mistVal = 0.22 + 0.18 * Math.sin(worldX * 2.1 + swayPhase * 0.45) + moonPath * 0.34;
            const crestVal = smoothstep(-0.32, 0.58, waveCombo) * (0.38 + moonPath * 0.5);
            lum = (mistVal * (1 - mistBlend) + crestVal * mistBlend) * sideFade * (0.35 + p * 1.4);
          } else {
            const crestMask = smoothstep(-0.24, 0.56, waveCombo);
            const grassTexture = 0.7 + 0.3 * Math.sin(worldX * 14.5 + hNoise * 3.14);
            lum = crestMask * grassTexture * (0.28 + p * 0.32 + moonPath * 0.4) * sideFade;
          }

          if (lum < 0.07) continue;

          const baseIdx = Math.floor(clamp(lum, 0, 1) * (ramp.length - 1));
          const jitterStep = hNoise < 0.24 ? -1 : hNoise > 0.76 ? 1 : 0;
          const charIdx = clamp(baseIdx + jitterStep, 0, ramp.length - 1);
          const ch = ramp[charIdx];
          if (ch === ' ') continue;

          const alphaNorm =
            p < 0.22
              ? clamp(((lum - 0.04) * 0.48 + moonPath * 0.18) * rowGrowth, 0, HB.meadowMistMaxAlpha)
              : clamp(
                  ((lum - 0.05) * 0.72 + moonPath * 0.12) * depthBright * rowGrowth,
                  0,
                  HB.meadowFieldMaxAlpha
                );
          ctx.fillStyle = pickStyle(moonPath, alphaNorm);
          ctx.fillText(ch, x, y);
        }

        y += rowStep;
        fieldRow++;
      }

      // 3B. Depth-Sorted Varied Grass Tufts & Meadow Wildflowers (Stage 1 short grass -> Stage 2 tall grass & flowers)
      for (let i = 0; i < MEADOW_FLORA.length; i++) {
        const item = MEADOW_FLORA[i];
        if (item.kind === 'grass') {
          if (item.grassClass === 'short') {
            const delay = (1 - item.p) * 0.42 + hash2d(item.seed, 5) * 0.08;
            const growth = easeOutCubic(clamp((stage1 - delay) / 0.48, 0, 1));
            if (growth > 0.01) {
              drawGrassTuft(ctx, item, w, horizonY, fieldHeight, tSec, reducedMotion, growth);
            }
          } else if (stage2 > 0.001) {
            const delay = (1 - item.p) * 0.2 + hash2d(item.seed, 11) * 0.14;
            const growth = easeOutCubic(clamp((stage2 - delay) / 0.62, 0, 1));
            if (growth > 0.01) {
              drawGrassTuft(ctx, item, w, horizonY, fieldHeight, tSec, reducedMotion, growth);
            }
          }
        } else if (stage2 > 0.001) {
          const delay = (1 - item.p) * 0.18 + hash2d(item.seed, 17) * 0.16;
          const growth = easeOutCubic(clamp((stage2 - delay) / 0.64, 0, 1));
          if (growth > 0.01) {
            drawMeadowFlower(ctx, item, w, horizonY, fieldHeight, tSec, reducedMotion, growth);
          }
        }
      }

      ctx.restore();
    };

    const startLoop = () => {
      if (!running) {
        running = true;
        lastFrameTime = 0;
        rafId = window.requestAnimationFrame(render);
      }
    };

    const onSceneWake = () => {
      const s = getSceneState();
      if (s.active || s.progress > 0.001) {
        startLoop();
      }
    };

    window.addEventListener('scene-wake', onSceneWake);

    const initialState = getSceneState();
    if (initialState.active || initialState.progress > 0.001) {
      startLoop();
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scene-wake', onSceneWake);
      mq.removeEventListener('change', onMotionChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[2] h-screen w-screen"
    />
  );
}
