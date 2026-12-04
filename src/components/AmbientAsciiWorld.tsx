import { useEffect, useRef } from 'react';

export type WorldTheme = 'sanctuary' | 'lotus' | 'meadow';

interface AmbientAsciiWorldProps {
  theme?: WorldTheme;
  opacity?: number;
}

const ASCII_RAMP = ' .,:;i1tfjrxnuvcz*#MW&8%B@$';
const NUMERIC_RAMP = ' .173459680';

function quadBezierPoint(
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

function quadBezierAngle(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  t: number
): number {
  const dx = 2 * (1 - t) * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
  const dy = 2 * (1 - t) * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
  return Math.atan2(dy, dx);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function drawSlenderLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  length: number,
  width: number,
  brightness: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(length * 0.25, -width, length * 0.78, -width * 0.55, length, 0);
  ctx.bezierCurveTo(length * 0.78, width * 0.55, length * 0.25, width, 0, 0);
  ctx.closePath();

  const grad = ctx.createLinearGradient(0, 0, length, 0);
  const base = Math.min(255, Math.round(45 * brightness));
  const mid = Math.min(255, Math.round(135 * brightness));
  const tip = Math.min(255, Math.round(230 * brightness));
  grad.addColorStop(0, `rgb(${base},${base},${base})`);
  grad.addColorStop(0.55, `rgb(${mid},${mid},${mid})`);
  grad.addColorStop(1, `rgb(${tip},${tip},${tip})`);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.restore();
}

// Tulip / cupped flower head
function drawCupFlower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  size: number,
  brightness: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + Math.PI / 2);

  // Outer left & right petals
  [-0.36, 0.36].forEach((rot) => {
    ctx.save();
    ctx.rotate(rot);
    drawSlenderLeaf(ctx, 0, 0, -Math.PI / 2, size * 1.05, size * 0.34, brightness * 0.9);
    ctx.restore();
  });

  // Inner center petal
  drawSlenderLeaf(ctx, 0, 0, -Math.PI / 2, size * 1.15, size * 0.36, brightness * 1.1);

  ctx.restore();
}

// Radiating multi-petal daisy/cosmos bloom
function drawStarFlower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  petals: number,
  rotation: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);

  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(radius * 0.32, -radius * 0.42, radius * 0.92, -radius * 0.38, radius, 0);
    ctx.bezierCurveTo(radius * 0.92, radius * 0.38, radius * 0.32, radius * 0.42, 0, 0);
    ctx.closePath();

    const grad = ctx.createRadialGradient(radius * 0.2, 0, 1, radius * 0.55, 0, radius * 0.9);
    grad.addColorStop(0, 'rgb(45,45,45)');
    grad.addColorStop(0.6, 'rgb(155,155,155)');
    grad.addColorStop(1, 'rgb(245,245,245)');
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = 'rgb(16,16,16)';
  ctx.fill();

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * radius * 0.14, Math.sin(a) * radius * 0.14, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgb(255,255,255)';
    ctx.fill();
  }

  ctx.restore();
}

// Lotus / wide layered bloom
function drawLotusFlower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  size: number,
  brightness: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + Math.PI / 2);

  [-0.85, -0.45, 0, 0.45, 0.85].forEach((rot) => {
    const len = size * (1.1 - Math.abs(rot) * 0.22);
    drawSlenderLeaf(ctx, 0, 0, -Math.PI / 2 + rot, len, size * 0.24, brightness * 0.92);
  });

  [-0.55, -0.18, 0.18, 0.55].forEach((rot) => {
    const len = size * 0.88;
    drawSlenderLeaf(ctx, 0, 4, -Math.PI / 2 + rot, len, size * 0.22, brightness * 1.1);
  });

  ctx.restore();
}

function drawPlumBlossom(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rotation: number,
  brightness = 1
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);

  // 5 rounded overlapping plum/sakura petals
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);

    ctx.beginPath();
    ctx.arc(radius * 0.56, 0, radius * 0.44, 0, Math.PI * 2);
    const grad = ctx.createRadialGradient(
      radius * 0.35,
      0,
      1,
      radius * 0.6,
      0,
      radius * 0.48
    );
    const rim = Math.min(255, Math.round(245 * brightness));
    const mid = Math.min(255, Math.round(165 * brightness));
    grad.addColorStop(0, 'rgb(45,45,45)');
    grad.addColorStop(0.55, `rgb(${mid},${mid},${mid})`);
    grad.addColorStop(1, `rgb(${rim},${rim},${rim})`);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
  }

  // Dark center + delicate stamen filaments & dots
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.24, 0, Math.PI * 2);
  ctx.fillStyle = 'rgb(18,18,18)';
  ctx.fill();

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const sx = Math.cos(a) * radius * 0.34;
    const sy = Math.sin(a) * radius * 0.34;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(sx, sy);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(sx, sy, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgb(255,255,255)';
    ctx.fill();
  }

  ctx.restore();
}

function drawRightHangingPlumBranch(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  tSec: number
) {
  const scale = Math.max(w / 1280, h / 720);
  const wind = Math.sin(tSec * 0.65) * 9 + Math.sin(tSec * 1.25) * 3.5;

  ctx.save();
  ctx.translate(w, -8);
  ctx.scale(scale, scale);

  const drawSumiSegment = (
    p0: [number, number],
    p1: [number, number],
    p2: [number, number],
    w0: number,
    w1: number,
    lum = 200
  ) => {
    const steps = 20;
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      const [x0, y0] = quadBezierPoint(p0, p1, p2, t0);
      const [x1, y1] = quadBezierPoint(p0, p1, p2, t1);
      // Slight organic brush-width irregularity
      const jitter = 1 + Math.sin(i * 2.3) * 0.14;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.strokeStyle = `rgb(${lum},${lum},${lum})`;
      ctx.lineWidth = Math.max(1.2, (w0 + (w1 - w0) * t0) * jitter);
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  };

  // Main S-curved hanging plum branch from top-right
  drawSumiSegment([-115, -10], [-145 + wind * 0.12, 85], [-210 + wind * 0.25, 165], 26, 17, 205);
  drawSumiSegment(
    [-210 + wind * 0.25, 165],
    [-115 + wind * 0.38, 255],
    [-225 + wind * 0.55, 365],
    17,
    12,
    200
  );
  drawSumiSegment(
    [-225 + wind * 0.55, 365],
    [-165 + wind * 0.72, 435],
    [-45 + wind * 0.95, 385],
    11,
    3.5,
    195
  );

  // Left-sweeping upper branch + drooping twigs
  drawSumiSegment(
    [-205 + wind * 0.25, 160],
    [-295 + wind * 0.45, 195],
    [-385 + wind * 0.75, 295],
    10,
    2.5,
    192
  );
  drawSumiSegment(
    [-280 + wind * 0.42, 195],
    [-310 + wind * 0.58, 255],
    [-305 + wind * 0.78, 320],
    5.5,
    1.8,
    185
  );

  // Upper-right short gnarled twig
  drawSumiSegment(
    [-135 + wind * 0.15, 78],
    [-75 + wind * 0.28, 105],
    [-45 + wind * 0.45, 185],
    7.5,
    2.2,
    188
  );

  // Mid-section horizontal blossom twigs
  drawSumiSegment(
    [-175 + wind * 0.42, 275],
    [-125 + wind * 0.58, 285],
    [-85 + wind * 0.78, 295],
    5,
    1.8,
    185
  );
  drawSumiSegment(
    [-205 + wind * 0.5, 330],
    [-255 + wind * 0.68, 315],
    [-295 + wind * 0.85, 345],
    4.5,
    1.6,
    182
  );

  // Lower trailing twigs hanging downward
  drawSumiSegment(
    [-205 + wind * 0.6, 395],
    [-245 + wind * 0.82, 475],
    [-275 + wind * 1.1, 565],
    5.5,
    1.5,
    185
  );
  drawSumiSegment(
    [-195 + wind * 0.62, 405],
    [-150 + wind * 0.85, 480],
    [-75 + wind * 1.1, 545],
    5,
    1.5,
    182
  );

  // Plum blossoms clustered along the S-curve and twigs
  const blossoms: Array<{ x: number; y: number; r: number; rot: number; swayMul: number }> = [
    { x: -185, y: 55, r: 16, rot: 0.2, swayMul: 0.15 },
    { x: -135, y: 125, r: 19, rot: 1.1, swayMul: 0.25 },
    { x: -62, y: 195, r: 22, rot: 0.6, swayMul: 0.45 },
    { x: -245, y: 195, r: 20, rot: 1.8, swayMul: 0.35 },
    { x: -325, y: 235, r: 21, rot: 0.4, swayMul: 0.55 },
    { x: -375, y: 292, r: 19, rot: 2.2, swayMul: 0.72 },
    { x: -295, y: 285, r: 23, rot: 1.3, swayMul: 0.62 },
    { x: -145, y: 282, r: 20, rot: 0.9, swayMul: 0.58 },
    { x: -95, y: 292, r: 18, rot: 2.5, swayMul: 0.75 },
    { x: -268, y: 342, r: 18, rot: 0.5, swayMul: 0.78 },
    { x: -195, y: 375, r: 24, rot: 1.5, swayMul: 0.62 },
    { x: -102, y: 392, r: 22, rot: 0.3, swayMul: 0.85 },
    { x: -42, y: 378, r: 16, rot: 2.0, swayMul: 0.95 },
    { x: -175, y: 445, r: 20, rot: 1.1, swayMul: 0.78 },
    { x: -265, y: 535, r: 21, rot: 0.7, swayMul: 1.05 },
    { x: -225, y: 555, r: 18, rot: 2.4, swayMul: 1.08 },
    { x: -82, y: 525, r: 17, rot: 1.6, swayMul: 1.05 },
  ];

  blossoms.forEach((bl, idx) => {
    const bx = bl.x + wind * bl.swayMul;
    const by = bl.y + Math.cos(tSec * 0.9 + idx) * 2;
    const rot = bl.rot + Math.sin(tSec * 0.8 + idx) * 0.08;
    drawPlumBlossom(ctx, bx, by, bl.r, rot, 0.95);
  });

  // Small closed buds & drifting ink-petal specks around the branch
  const specks: Array<[number, number, number, number]> = [
    [-95, 58, 4.5, 0.15],
    [-220, 115, 5, 0.22],
    [-115, 165, 4, 0.3],
    [-355, 225, 5, 0.6],
    [-235, 255, 4.5, 0.45],
    [-165, 325, 4, 0.55],
    [-55, 345, 5, 0.85],
    [-285, 435, 4.5, 0.8],
    [-135, 475, 5, 0.9],
    [-195, 520, 4, 0.95],
  ];

  specks.forEach(([sx, sy, sr, sm], idx) => {
    const driftX = wind * sm + Math.sin(tSec * 1.1 + idx * 1.3) * 4;
    const driftY = Math.cos(tSec * 0.85 + idx) * 3;
    ctx.beginPath();
    ctx.arc(sx + driftX, sy + driftY, sr, 0, Math.PI * 2);
    ctx.fillStyle = 'rgb(210,210,210)';
    ctx.fill();
  });

  ctx.restore();
}

function drawLeftWindsweptTree(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  tSec: number
) {
  const scale = Math.max(w / 1280, h / 720);
  const wind = Math.sin(tSec * 0.65) * 9 + Math.sin(tSec * 1.3) * 3;

  ctx.save();
  ctx.translate(0, h + 10);
  ctx.scale(scale, scale);

  // 1. Wide, rugged grounded root flare & exposed surface roots
  ctx.beginPath();
  ctx.moveTo(-15, 0);
  ctx.quadraticCurveTo(30, -14, 72, -62);
  ctx.quadraticCurveTo(118, -14, 240, 0);
  ctx.closePath();
  ctx.fillStyle = 'rgb(185,185,185)';
  ctx.fill();

  // Helper for organic tapered gnarled branches with slight bark irregularity
  const drawGnarledSegment = (
    p0: [number, number],
    p1: [number, number],
    p2: [number, number],
    w0: number,
    w1: number,
    lum = 200
  ) => {
    const steps = 22;
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      const [x0, y0] = quadBezierPoint(p0, p1, p2, t0);
      const [x1, y1] = quadBezierPoint(p0, p1, p2, t1);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.strokeStyle = `rgb(${lum},${lum},${lum})`;
      ctx.lineWidth = Math.max(1.2, w0 + (w1 - w0) * t0);
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  };

  // 2. Massive S-curved trunk rising high
  drawGnarledSegment([88, -16], [36, -125], [118 + wind * 0.15, -265], 42, 24, 205);
  // Lower-left gnarled broken stub & sub-fork
  drawGnarledSegment([56, -108], [30, -142], [12, -182], 18, 5, 178);
  drawGnarledSegment([30, -144], [48, -162], [58, -186], 7, 2.5, 168);

  // Main trunk continuing upward-right into the heart of the crown
  drawGnarledSegment(
    [118 + wind * 0.15, -265],
    [195 + wind * 0.3, -375],
    [310 + wind * 0.55, -455],
    24,
    12,
    210
  );

  // 3. Complex multi-level boughs, limbs & bare windswept twigs
  // Upper-left towering crown bough
  drawGnarledSegment(
    [124 + wind * 0.15, -270],
    [82 + wind * 0.28, -375],
    [58 + wind * 0.5, -495],
    16,
    6,
    195
  );
  // Left-reaching lower-crown limbs
  drawGnarledSegment(
    [86 + wind * 0.25, -365],
    [42 + wind * 0.35, -385],
    [8 + wind * 0.5, -415],
    9,
    3,
    185
  );
  drawGnarledSegment(
    [68 + wind * 0.4, -445],
    [35 + wind * 0.5, -468],
    [12 + wind * 0.6, -495],
    6.5,
    2,
    180
  );
  // Inner-left forked twigs
  drawGnarledSegment(
    [102 + wind * 0.25, -345],
    [138 + wind * 0.38, -425],
    [155 + wind * 0.55, -525],
    10,
    3.5,
    192
  );

  // High central canopy bough & forks
  drawGnarledSegment(
    [205 + wind * 0.32, -385],
    [255 + wind * 0.48, -485],
    [335 + wind * 0.75, -565],
    13,
    4,
    200
  );
  drawGnarledSegment(
    [258 + wind * 0.48, -485],
    [225 + wind * 0.6, -545],
    [195 + wind * 0.75, -590],
    7.5,
    2.5,
    190
  );

  // Long sweeping right boughs
  drawGnarledSegment(
    [285 + wind * 0.5, -438],
    [385 + wind * 0.72, -468],
    [495 + wind * 1.0, -492],
    11,
    3,
    198
  );
  drawGnarledSegment(
    [375 + wind * 0.7, -465],
    [435 + wind * 0.88, -512],
    [510 + wind * 1.1, -545],
    6,
    2,
    188
  );

  // Lower-right dramatic bare windswept branches & forked twigs (iconic reference silhouette)
  drawGnarledSegment(
    [265 + wind * 0.45, -420],
    [365 + wind * 0.7, -395],
    [485 + wind * 1.15, -372],
    7,
    1.8,
    190
  );
  drawGnarledSegment(
    [390 + wind * 0.75, -390],
    [445 + wind * 0.95, -412],
    [515 + wind * 1.2, -428],
    3.2,
    1.2,
    180
  );
  drawGnarledSegment(
    [445 + wind * 0.95, -380],
    [495 + wind * 1.1, -355],
    [545 + wind * 1.3, -342],
    2.4,
    1.0,
    172
  );
  drawGnarledSegment(
    [195 + wind * 0.35, -355],
    [265 + wind * 0.55, -335],
    [345 + wind * 0.85, -348],
    6,
    2,
    182
  );

  // 4. Dense, lacy, multi-layered foliage clouds (16 pads, ~850 fine leaf stipples)
  const foliagePads: Array<{
    cx: number;
    cy: number;
    rx: number;
    ry: number;
    count: number;
    seed: number;
  }> = [
    // Left crown layers
    { cx: 52, cy: -485, rx: 62, ry: 30, count: 65, seed: 11 },
    { cx: 28, cy: -415, rx: 48, ry: 26, count: 48, seed: 23 },
    { cx: 95, cy: -525, rx: 70, ry: 32, count: 72, seed: 37 },
    { cx: 65, cy: -360, rx: 42, ry: 22, count: 38, seed: 41 },
    // High central crown
    { cx: 185, cy: -565, rx: 86, ry: 36, count: 95, seed: 53 },
    { cx: 145, cy: -485, rx: 72, ry: 30, count: 75, seed: 61 },
    { cx: 275, cy: -560, rx: 82, ry: 34, count: 88, seed: 71 },
    { cx: 235, cy: -480, rx: 74, ry: 28, count: 72, seed: 79 },
    // Right windswept canopy layers
    { cx: 365, cy: -535, rx: 80, ry: 30, count: 80, seed: 89 },
    { cx: 445, cy: -515, rx: 68, ry: 24, count: 62, seed: 103 },
    { cx: 505, cy: -495, rx: 48, ry: 18, count: 40, seed: 113 },
    { cx: 345, cy: -445, rx: 66, ry: 22, count: 55, seed: 127 },
    { cx: 415, cy: -430, rx: 54, ry: 20, count: 42, seed: 139 },
    // Inner lower-crown pockets
    { cx: 175, cy: -410, rx: 52, ry: 22, count: 42, seed: 149 },
    { cx: 295, cy: -365, rx: 46, ry: 18, count: 34, seed: 163 },
  ];

  foliagePads.forEach((pad, pIdx) => {
    const padSwayX = wind * (0.42 + pIdx * 0.04) + Math.sin(tSec * 1.15 + pIdx) * 4;
    const padSwayY = Math.cos(tSec * 0.9 + pIdx) * 1.8;

    for (let i = 0; i < pad.count; i++) {
      const h1 = Math.sin(pad.seed * 12.9898 + i * 78.233) * 43758.5453;
      const h2 = Math.sin(pad.seed * 39.346 + i * 19.137) * 24634.6345;
      const r1 = h1 - Math.floor(h1);
      const r2 = h2 - Math.floor(h2);

      const angle = r1 * Math.PI * 2;
      const rad = Math.sqrt(r2);
      const lx = pad.cx + padSwayX + Math.cos(angle) * pad.rx * rad;
      const ly = pad.cy + padSwayY + Math.sin(angle) * pad.ry * rad;
      const leafSize = 5.5 + (i % 6) * 1.9;
      const bright = 0.5 + (1 - rad * 0.45) * 0.52;
      const leafAngle = (r1 - 0.5) * 2.6 + Math.sin(tSec * 1.5 + i) * 0.14;

      drawSlenderLeaf(ctx, lx, ly, leafAngle, leafSize, leafSize * 0.46, bright);
    }
  });

  ctx.restore();
}

export default function AmbientAsciiWorld({
  theme = 'sanctuary',
  opacity = 0.62,
}: AmbientAsciiWorldProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const offscreen = document.createElement('canvas');
    const offCtx = offscreen.getContext('2d', { willReadFrequently: true });
    if (!offCtx) return;

    const pointer = { x: -9999, y: -9999, active: false };

    const onPointerMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };
    const onPointerLeave = () => {
      pointer.active = false;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave);

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = mq.matches;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };
    mq.addEventListener('change', onMotionChange);

    // 3 yellow fireflies: 1 on the left (near tree), 2 on the right (near flowers)
    interface Firefly {
      side: 'left' | 'right';
      nx: number; // normalized x 0..1
      ny: number; // normalized y 0..1
      vx: number;
      vy: number;
      tx: number;
      ty: number;
      phase: number;
      pulseSpeed: number;
    }

    const randomInRange = (min: number, max: number) => min + Math.random() * (max - min);
    const pickTarget = (side: 'left' | 'right'): [number, number] =>
      side === 'left'
        ? [randomInRange(0.06, 0.32), randomInRange(0.22, 0.78)]
        : [randomInRange(0.68, 0.94), randomInRange(0.22, 0.82)];

    const fireflies: Firefly[] = (['left', 'right', 'right'] as const).map((side, idx) => {
      const [x0, y0] = pickTarget(side);
      const [tx, ty] = pickTarget(side);
      return {
        side,
        nx: x0,
        ny: y0,
        vx: 0,
        vy: 0,
        tx,
        ty,
        phase: idx * 2.1 + Math.random() * 2,
        pulseSpeed: 1.4 + idx * 0.35,
      };
    });

    let rafId = 0;
    let lastFrameTime = 0;

    const render = (now: number) => {
      rafId = window.requestAnimationFrame(render);
      if (now - lastFrameTime < 45) return;
      lastFrameTime = now;

      const w = window.innerWidth;
      const h = window.innerHeight;
      if (w === 0 || h === 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.floor(w * dpr);
      const targetH = Math.floor(h * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const cellW = 7;
      const cellH = 11.5;
      const cols = Math.max(48, Math.floor(w / cellW));
      const rows = Math.max(28, Math.floor(h / cellH));

      if (offscreen.width !== cols || offscreen.height !== rows) {
        offscreen.width = cols;
        offscreen.height = rows;
      }

      offCtx.setTransform(1, 0, 0, 1, 0, 0);
      offCtx.fillStyle = '#000000';
      offCtx.fillRect(0, 0, cols, rows);

      const tSec = reducedMotion ? 0 : now * 0.001;
      drawLeftWindsweptTree(offCtx, cols, rows, tSec);
      drawRightHangingPlumBranch(offCtx, cols, rows, tSec);

      const imgData = offCtx.getImageData(0, 0, cols, rows).data;
      const ramp = theme === 'lotus' ? NUMERIC_RAMP : ASCII_RAMP;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.font = '10px "IBM Plex Mono", ui-monospace, monospace';
      ctx.textBaseline = 'top';

      const isNarrow = w < 768;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = (r * cols + c) * 4;
          const lum = imgData[idx];
          if (lum < 14) continue;

          const px = c * cellW;
          const py = r * cellH;

          // Keep center content completely unobstructed; show tree on left & flowers on right
          const xNorm = px / w;
          const leftMask = isNarrow
            ? (1 - smoothstep(0.04, 0.36, xNorm)) * 0.42
            : 1 - smoothstep(0.24, 0.48, xNorm);
          const rightMask = isNarrow
            ? smoothstep(0.64, 0.96, xNorm) * 0.42
            : smoothstep(0.58, 0.84, xNorm);
          const edgeMask = Math.max(leftMask, rightMask);

          if (edgeMask <= 0.01) continue;

          const norm = lum / 255;
          const charIdx = Math.min(ramp.length - 1, Math.floor(norm * (ramp.length - 1)));
          const ch = ramp[charIdx];
          if (ch === ' ') continue;

          let alpha = (0.18 + norm * 0.66) * opacity * edgeMask;

          if (pointer.active) {
            const pDist = Math.hypot(pointer.x - px, pointer.y - py);
            if (pDist < 120) {
              alpha = Math.min(0.9, alpha + (1 - pDist / 120) * 0.25 * edgeMask);
            }
          }

          ctx.fillStyle = `rgba(228, 228, 231, ${alpha.toFixed(2)})`;
          ctx.fillText(ch, px, py);
        }
      }

      // Draw 3 warm yellow fireflies (1 left, 2 right)
      fireflies.forEach((ff) => {
        if (!reducedMotion) {
          const dx = ff.tx - ff.nx;
          const dy = ff.ty - ff.ny;
          const dist = Math.hypot(dx, dy);
          if (dist < 0.03) {
            const [ntx, nty] = pickTarget(ff.side);
            ff.tx = ntx;
            ff.ty = nty;
          } else {
            ff.vx += (dx / dist) * 0.00018 + (Math.random() - 0.5) * 0.00012;
            ff.vy += (dy / dist) * 0.00018 + (Math.random() - 0.5) * 0.00012;
          }

          // Gentle damping & speed cap for calm organic flight
          ff.vx *= 0.96;
          ff.vy *= 0.96;
          const speed = Math.hypot(ff.vx, ff.vy);
          if (speed > 0.0022) {
            ff.vx = (ff.vx / speed) * 0.0022;
            ff.vy = (ff.vy / speed) * 0.0022;
          }

          ff.nx += ff.vx;
          ff.ny += ff.vy;

          // Keep each firefly within its designated side bounds
          const minX = ff.side === 'left' ? 0.04 : 0.66;
          const maxX = ff.side === 'left' ? 0.34 : 0.96;
          ff.nx = Math.max(minX, Math.min(maxX, ff.nx));
          ff.ny = Math.max(0.15, Math.min(0.88, ff.ny));
        }

        const fx = ff.nx * w;
        const fy = ff.ny * h;

        // Depth oscillation: z < 0 means behind trees/flowers; z >= 0 means in front
        const z = reducedMotion ? 1 : Math.sin(tSec * 0.45 + ff.phase * 1.7);
        if (z < 0) {
          const fc = Math.max(0, Math.min(cols - 1, Math.floor(fx / cellW)));
          const fr = Math.max(0, Math.min(rows - 1, Math.floor(fy / cellH)));
          let occluded = false;
          for (let dr = -1; dr <= 1 && !occluded; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nr = Math.max(0, Math.min(rows - 1, fr + dr));
              const nc = Math.max(0, Math.min(cols - 1, fc + dc));
              if (imgData[(nr * cols + nc) * 4] >= 14) {
                occluded = true;
                break;
              }
            }
          }
          if (occluded) return;
        }

        const pulse = reducedMotion
          ? 0.85
          : 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(tSec * ff.pulseSpeed + ff.phase));

        // Soft warm yellow outer glow
        const glow = ctx.createRadialGradient(fx, fy, 0, fx, fy, 18);
        glow.addColorStop(0, `rgba(253, 224, 71, ${(0.55 * pulse).toFixed(2)})`);
        glow.addColorStop(0.45, `rgba(250, 204, 21, ${(0.22 * pulse).toFixed(2)})`);
        glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(fx, fy, 18, 0, Math.PI * 2);
        ctx.fill();

        // Crisp yellow ASCII/dot core
        ctx.fillStyle = `rgba(254, 240, 138, ${(0.6 + 0.4 * pulse).toFixed(2)})`;
        ctx.font = '11px "IBM Plex Mono", ui-monospace, monospace';
        ctx.fillText('*', fx - 3, fy - 5);
      });
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      mq.removeEventListener('change', onMotionChange);
    };
  }, [theme, opacity]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-screen w-screen"
    />
  );
}
