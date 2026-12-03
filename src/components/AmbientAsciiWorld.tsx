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

function drawShadedLeaf(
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
  ctx.bezierCurveTo(length * 0.28, -width, length * 0.78, -width * 0.62, length, 0);
  ctx.bezierCurveTo(length * 0.78, width * 0.62, length * 0.28, width, 0, 0);
  ctx.closePath();

  const grad = ctx.createLinearGradient(0, -width * 0.6, length, width * 0.6);
  const edge = Math.min(255, Math.round(225 * brightness));
  const mid = Math.min(255, Math.round(108 * brightness));
  const shadow = Math.min(255, Math.round(36 * brightness));
  grad.addColorStop(0, `rgb(${shadow},${shadow},${shadow})`);
  grad.addColorStop(0.55, `rgb(${mid},${mid},${mid})`);
  grad.addColorStop(1, `rgb(${edge},${edge},${edge})`);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.lineTo(length * 0.85, 0);
  ctx.strokeStyle = `rgba(255,255,255,${Math.min(0.55, 0.3 * brightness)})`;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.restore();
}

function drawShadedFlower(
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
    ctx.bezierCurveTo(radius * 0.35, -radius * 0.48, radius * 0.95, -radius * 0.42, radius, 0);
    ctx.bezierCurveTo(radius * 0.95, radius * 0.42, radius * 0.35, radius * 0.48, 0, 0);
    ctx.closePath();

    const grad = ctx.createRadialGradient(radius * 0.25, 0, 1, radius * 0.55, 0, radius * 0.85);
    grad.addColorStop(0, 'rgb(38,38,38)');
    grad.addColorStop(0.65, 'rgb(145,145,145)');
    grad.addColorStop(1, 'rgb(240,240,240)');
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgb(14,14,14)';
  ctx.fill();

  ctx.restore();
}

interface BranchSpec {
  p0: [number, number];
  p1: [number, number];
  p2: [number, number];
  baseWidth: number;
  leaves: Array<{
    t: number;
    angle: number;
    length: number;
    width: number;
    brightness: number;
    phase: number;
  }>;
  flowers?: Array<{ t: number; r: number; p: number; ph: number }>;
}

function drawBranchNetwork(
  ctx: CanvasRenderingContext2D,
  branches: BranchSpec[],
  tSec: number
) {
  branches.forEach((b) => {
    const steps = 22;
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      const [x0, y0] = quadBezierPoint(b.p0, b.p1, b.p2, t0);
      const [x1, y1] = quadBezierPoint(b.p0, b.p1, b.p2, t1);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.strokeStyle = `rgb(${145 + t0 * 75},${145 + t0 * 75},${145 + t0 * 75})`;
      ctx.lineWidth = Math.max(1.4, b.baseWidth * (1 - t0 * 0.74));
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    b.leaves.forEach((leaf) => {
      const [lx, ly] = quadBezierPoint(b.p0, b.p1, b.p2, leaf.t);
      const ang = quadBezierAngle(b.p0, b.p1, b.p2, leaf.t);
      const sway = Math.sin(tSec * 1.25 + leaf.phase) * 0.1;
      drawShadedLeaf(ctx, lx, ly, ang + leaf.angle + sway, leaf.length, leaf.width, leaf.brightness);
    });

    if (b.flowers) {
      b.flowers.forEach((fl) => {
        const [fx, fy] = quadBezierPoint(b.p0, b.p1, b.p2, fl.t);
        const rot = Math.sin(tSec * 0.8 + fl.ph) * 0.12 + fl.ph;
        drawShadedFlower(ctx, fx, fy, fl.r, fl.p, rot);
      });
    }
  });
}

function drawHangingVine(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  length: number,
  curveX: number,
  tSec: number,
  phase: number,
  hasBlossoms: boolean
) {
  const swayTip = Math.sin(tSec * 1.05 + phase) * 18 + Math.sin(tSec * 1.8 + phase) * 6;
  const swayMid = swayTip * 0.45;

  const p0: [number, number] = [startX, startY];
  const p1: [number, number] = [startX + curveX + swayMid, startY + length * 0.5];
  const p2: [number, number] = [startX + curveX * 1.2 + swayTip, startY + length];

  ctx.beginPath();
  ctx.moveTo(p0[0], p0[1]);
  ctx.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]);
  ctx.strokeStyle = 'rgb(165,165,165)';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.stroke();

  const leafCount = Math.floor(length / 28);
  for (let i = 1; i <= leafCount; i++) {
    const t = i / (leafCount + 1);
    const [lx, ly] = quadBezierPoint(p0, p1, p2, t);
    const ang = quadBezierAngle(p0, p1, p2, t);
    const side = i % 2 === 0 ? 1 : -1;
    const leafSize = (1 - t * 0.35) * 30;
    const leafSway = Math.sin(tSec * 1.5 + phase + i * 0.6) * 0.1;

    drawShadedLeaf(
      ctx,
      lx,
      ly,
      ang + side * 0.72 + leafSway,
      leafSize,
      leafSize * 0.34,
      0.78 + (i % 3) * 0.08
    );

    if (hasBlossoms && i % 3 === 0) {
      drawShadedFlower(ctx, lx + side * 8, ly + 6, 15, 5, tSec * 0.4 + i, );
    }
  }

  if (hasBlossoms) {
    drawShadedFlower(ctx, p2[0], p2[1], 18, 5, tSec * 0.5 + phase);
  }
}

function drawSanctuaryEdges(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  tSec: number
) {
  const wind = Math.sin(tSec * 0.7) * 11 + Math.sin(tSec * 1.35) * 4;
  const scale = Math.max(w / 1280, h / 720);

  // 1. BOTTOM-RIGHT: Complex ancient multi-tiered tree
  ctx.save();
  ctx.translate(w, h);
  ctx.scale(scale, scale);

  drawBranchNetwork(
    ctx,
    [
      // Main gnarled trunk rising high
      {
        p0: [15, 30],
        p1: [-55 + wind * 0.25, -240],
        p2: [-155 + wind * 0.7, -540],
        baseWidth: 22,
        leaves: [
          { t: 0.3, angle: -0.6, length: 50, width: 15, brightness: 0.72, phase: 0.2 },
          { t: 0.48, angle: 0.55, length: 56, width: 17, brightness: 0.84, phase: 0.9 },
          { t: 0.65, angle: -0.52, length: 54, width: 17, brightness: 0.9, phase: 1.6 },
          { t: 0.8, angle: 0.45, length: 48, width: 15, brightness: 0.95, phase: 2.3 },
          { t: 0.92, angle: -0.35, length: 40, width: 12, brightness: 0.88, phase: 3.0 },
        ],
        flowers: [
          { t: 0.96, r: 34, p: 6, ph: 0.4 },
          { t: 0.68, r: 22, p: 5, ph: 1.9 },
        ],
      },
      // Primary lower-left bough
      {
        p0: [-25, -135],
        p1: [-145 + wind * 0.4, -205],
        p2: [-285 + wind * 1.0, -275],
        baseWidth: 13,
        leaves: [
          { t: 0.22, angle: -0.58, length: 46, width: 14, brightness: 0.76, phase: 0.5 },
          { t: 0.45, angle: 0.52, length: 52, width: 16, brightness: 0.88, phase: 1.3 },
          { t: 0.68, angle: -0.48, length: 48, width: 15, brightness: 0.94, phase: 2.1 },
          { t: 0.88, angle: 0.4, length: 40, width: 12, brightness: 0.9, phase: 2.8 },
        ],
        flowers: [{ t: 0.95, r: 30, p: 5, ph: 1.2 }],
      },
      // Secondary sub-twig branching downward-left from lower-left bough
      {
        p0: [-150 + wind * 0.45, -205],
        p1: [-205 + wind * 0.7, -175],
        p2: [-265 + wind * 1.1, -135],
        baseWidth: 6.5,
        leaves: [
          { t: 0.3, angle: -0.5, length: 36, width: 11, brightness: 0.8, phase: 0.8 },
          { t: 0.65, angle: 0.48, length: 38, width: 12, brightness: 0.88, phase: 1.7 },
        ],
        flowers: [{ t: 0.94, r: 22, p: 5, ph: 2.5 }],
      },
      // Mid-upper sweeping bough
      {
        p0: [-75 + wind * 0.35, -310],
        p1: [-175 + wind * 0.6, -370],
        p2: [-275 + wind * 1.1, -430],
        baseWidth: 10,
        leaves: [
          { t: 0.25, angle: -0.55, length: 44, width: 13, brightness: 0.8, phase: 0.7 },
          { t: 0.55, angle: 0.5, length: 48, width: 14, brightness: 0.9, phase: 1.5 },
          { t: 0.85, angle: -0.42, length: 40, width: 12, brightness: 0.95, phase: 2.4 },
        ],
        flowers: [{ t: 0.96, r: 26, p: 6, ph: 2.1 }],
      },
      // Sub-twig reaching up from mid-upper bough
      {
        p0: [-165 + wind * 0.6, -365],
        p1: [-195 + wind * 0.8, -435],
        p2: [-215 + wind * 1.0, -505],
        baseWidth: 5.5,
        leaves: [
          { t: 0.4, angle: 0.5, length: 34, width: 10, brightness: 0.84, phase: 1.1 },
          { t: 0.78, angle: -0.45, length: 32, width: 10, brightness: 0.92, phase: 2.2 },
        ],
        flowers: [{ t: 0.96, r: 20, p: 5, ph: 0.9 }],
      },
      // Low root-level wildflower branch
      {
        p0: [-10, -45],
        p1: [-105 + wind * 0.25, -70],
        p2: [-220 + wind * 0.7, -90],
        baseWidth: 7.5,
        leaves: [
          { t: 0.32, angle: -0.45, length: 40, width: 12, brightness: 0.74, phase: 0.4 },
          { t: 0.68, angle: 0.45, length: 42, width: 13, brightness: 0.86, phase: 1.6 },
        ],
        flowers: [{ t: 0.94, r: 24, p: 5, ph: 3.1 }],
      },
    ],
    tSec
  );
  ctx.restore();

  // 2. TOP-RIGHT: Hanging cascading vines ("tanaman merambat menjuntai")
  ctx.save();
  ctx.translate(w, 0);
  ctx.scale(scale, scale);

  drawHangingVine(ctx, -35, -10, 340, -65, tSec, 0.2, true);
  drawHangingVine(ctx, -95, -10, 270, -45, tSec, 1.4, true);
  drawHangingVine(ctx, -160, -10, 200, -35, tSec, 2.5, false);
  drawHangingVine(ctx, -230, -10, 145, -25, tSec, 3.3, true);

  ctx.restore();

  // 3. BOTTOM-LEFT: Layered tree branches, ferns & wildflowers
  ctx.save();
  ctx.translate(0, h);
  ctx.scale(scale, scale);

  drawBranchNetwork(
    ctx,
    [
      {
        p0: [-12, 25],
        p1: [52 + wind * 0.28, -210],
        p2: [155 + wind * 0.8, -460],
        baseWidth: 18,
        leaves: [
          { t: 0.28, angle: 0.6, length: 50, width: 15, brightness: 0.74, phase: 0.4 },
          { t: 0.5, angle: -0.55, length: 56, width: 17, brightness: 0.86, phase: 1.2 },
          { t: 0.72, angle: 0.48, length: 50, width: 15, brightness: 0.92, phase: 2.0 },
          { t: 0.9, angle: -0.4, length: 42, width: 13, brightness: 0.88, phase: 2.8 },
        ],
        flowers: [
          { t: 0.96, r: 32, p: 6, ph: 1.1 },
          { t: 0.58, r: 22, p: 5, ph: 2.9 },
        ],
      },
      {
        p0: [35, -155],
        p1: [130 + wind * 0.4, -225],
        p2: [245 + wind * 1.0, -295],
        baseWidth: 10,
        leaves: [
          { t: 0.3, angle: 0.55, length: 44, width: 13, brightness: 0.78, phase: 0.8 },
          { t: 0.62, angle: -0.48, length: 48, width: 15, brightness: 0.9, phase: 1.7 },
          { t: 0.86, angle: 0.4, length: 38, width: 12, brightness: 0.86, phase: 2.6 },
        ],
        flowers: [{ t: 0.95, r: 26, p: 5, ph: 2.4 }],
      },
      {
        p0: [125 + wind * 0.4, -220],
        p1: [185 + wind * 0.7, -185],
        p2: [235 + wind * 1.0, -145],
        baseWidth: 5.5,
        leaves: [
          { t: 0.38, angle: 0.5, length: 34, width: 10, brightness: 0.82, phase: 1.3 },
          { t: 0.75, angle: -0.45, length: 36, width: 11, brightness: 0.9, phase: 2.2 },
        ],
        flowers: [{ t: 0.94, r: 20, p: 5, ph: 0.5 }],
      },
      {
        p0: [10, -45],
        p1: [105 + wind * 0.25, -75],
        p2: [205 + wind * 0.7, -105],
        baseWidth: 7.5,
        leaves: [
          { t: 0.4, angle: 0.48, length: 38, width: 11, brightness: 0.76, phase: 1.3 },
          { t: 0.78, angle: -0.42, length: 40, width: 12, brightness: 0.88, phase: 2.6 },
        ],
        flowers: [{ t: 0.95, r: 24, p: 5, ph: 0.6 }],
      },
    ],
    tSec
  );

  ctx.restore();

  // 4. TOP-LEFT: Delicate hanging tendrils balancing the upper frame
  ctx.save();
  ctx.translate(0, 0);
  ctx.scale(scale, scale);

  drawHangingVine(ctx, 40, -10, 230, 50, tSec, 0.9, true);
  drawHangingVine(ctx, 110, -10, 165, 35, tSec, 2.1, false);

  ctx.restore();
}

function drawEdgeLotus(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  tSec: number
) {
  const scale = Math.min(w / 620, h / 520) * 0.95;
  const wind = Math.sin(tSec * 0.7) * 9;

  // Right-edge giant lotus
  ctx.save();
  ctx.translate(w * 0.85, h * 0.94);
  ctx.scale(scale, scale);

  ctx.beginPath();
  ctx.moveTo(0, 60);
  ctx.quadraticCurveTo(wind * 0.35, -80, wind * 0.7, -200);
  ctx.strokeStyle = 'rgb(175,175,175)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke();

  const cx = wind * 0.7;
  const cy = -210;
  [-1.15, -0.72, -0.32, 0, 0.32, 0.72, 1.15].forEach((angle, idx) => {
    const len = 160 - Math.abs(angle) * 32;
    const width = 30 - Math.abs(angle) * 5;
    const sway = Math.sin(tSec * 1.1 + idx) * 0.03;
    drawShadedLeaf(ctx, cx, cy, -Math.PI / 2 + angle + sway, len, width, 0.86);
  });
  [-0.92, -0.46, 0, 0.46, 0.92].forEach((angle, idx) => {
    const len = 130 - Math.abs(angle) * 24;
    const width = 26;
    const sway = Math.sin(tSec * 1.3 + idx + 1) * 0.03;
    drawShadedLeaf(ctx, cx, cy + 8, -Math.PI / 2 + angle + sway, len, width, 1.05);
  });

  ctx.restore();

  // Top-right & Left-edge vines/lotus for richness
  ctx.save();
  ctx.translate(w, 0);
  ctx.scale(scale, scale);
  drawHangingVine(ctx, -40, -10, 220, -45, tSec, 0.5, true);
  ctx.restore();

  ctx.save();
  ctx.translate(w * 0.14, h * 0.96);
  ctx.scale(scale * 0.75, scale * 0.75);

  ctx.beginPath();
  ctx.moveTo(0, 50);
  ctx.quadraticCurveTo(-wind * 0.3, -60, wind * 0.5, -165);
  ctx.strokeStyle = 'rgb(155,155,155)';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.stroke();

  [-0.95, -0.45, 0, 0.45, 0.95].forEach((angle, idx) => {
    const len = 130 - Math.abs(angle) * 24;
    const width = 24;
    const sway = Math.sin(tSec * 1.15 + idx) * 0.03;
    drawShadedLeaf(ctx, wind * 0.5, -172, -Math.PI / 2 + angle + sway, len, width, 0.92);
  });

  ctx.restore();
}

export default function AmbientAsciiWorld({
  theme = 'sanctuary',
  opacity = 0.6,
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
      if (theme === 'lotus') {
        drawEdgeLotus(offCtx, cols, rows, tSec);
      } else {
        drawSanctuaryEdges(offCtx, cols, rows, tSec);
      }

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

          // Keep center reading column completely clean
          const centerDistNorm = Math.abs(px - w * 0.5) / (w * 0.5);
          const edgeMask = isNarrow
            ? smoothstep(0.58, 0.98, centerDistNorm) * 0.45
            : smoothstep(0.32, 0.64, centerDistNorm);

          if (edgeMask <= 0.01) continue;

          const norm = lum / 255;
          const charIdx = Math.min(ramp.length - 1, Math.floor(norm * (ramp.length - 1)));
          const ch = ramp[charIdx];
          if (ch === ' ') continue;

          let alpha = (0.16 + norm * 0.64) * opacity * edgeMask;

          if (pointer.active) {
            const pDist = Math.hypot(pointer.x - px, pointer.y - py);
            if (pDist < 120) {
              alpha = Math.min(0.88, alpha + (1 - pDist / 120) * 0.24 * edgeMask);
            }
          }

          ctx.fillStyle = `rgba(228, 228, 231, ${alpha.toFixed(2)})`;
          ctx.fillText(ch, px, py);
        }
      }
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
