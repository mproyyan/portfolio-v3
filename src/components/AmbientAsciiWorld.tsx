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
  const edge = Math.min(255, Math.round(220 * brightness));
  const mid = Math.min(255, Math.round(105 * brightness));
  const shadow = Math.min(255, Math.round(35 * brightness));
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
    grad.addColorStop(0, 'rgb(40,40,40)');
    grad.addColorStop(0.65, 'rgb(145,145,145)');
    grad.addColorStop(1, 'rgb(235,235,235)');
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgb(16,16,16)';
  ctx.fill();

  ctx.restore();
}

function drawBranchNetwork(
  ctx: CanvasRenderingContext2D,
  branches: Array<{
    p0: [number, number];
    p1: [number, number];
    p2: [number, number];
    baseWidth: number;
    leaves: Array<{ t: number; angle: number; length: number; width: number; brightness: number; phase: number }>;
    flower?: { r: number; p: number; ph: number };
  }>,
  tSec: number
) {
  branches.forEach((b) => {
    const steps = 24;
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      const [x0, y0] = quadBezierPoint(b.p0, b.p1, b.p2, t0);
      const [x1, y1] = quadBezierPoint(b.p0, b.p1, b.p2, t1);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.strokeStyle = `rgb(${140 + t0 * 75},${140 + t0 * 75},${140 + t0 * 75})`;
      ctx.lineWidth = Math.max(1.6, b.baseWidth * (1 - t0 * 0.74));
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    b.leaves.forEach((leaf) => {
      const [lx, ly] = quadBezierPoint(b.p0, b.p1, b.p2, leaf.t);
      const ang = quadBezierAngle(b.p0, b.p1, b.p2, leaf.t);
      const sway = Math.sin(tSec * 1.15 + leaf.phase) * 0.07;
      drawShadedLeaf(ctx, lx, ly, ang + leaf.angle + sway, leaf.length, leaf.width, leaf.brightness);
    });

    if (b.flower) {
      const [fx, fy] = quadBezierPoint(b.p0, b.p1, b.p2, 0.96);
      const rot = Math.sin(tSec * 0.7 + b.flower.ph) * 0.1 + b.flower.ph;
      drawShadedFlower(ctx, fx, fy, b.flower.r, b.flower.p, rot);
    }
  });
}

function drawSanctuaryEdges(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  tSec: number,
  scrollRatio: number
) {
  const wind = Math.sin(tSec * 0.65) * 10 + Math.sin(tSec * 1.2) * 4;
  const panY = -scrollRatio * 120;
  const scale = Math.max(w / 1280, h / 720);

  // RIGHT SIDE: Tall sweeping tree & blossoms framing the right edge
  ctx.save();
  ctx.translate(w, h * 0.95 + panY);
  ctx.scale(scale, scale);

  drawBranchNetwork(
    ctx,
    [
      {
        p0: [20, 40],
        p1: [-45 + wind * 0.3, -240],
        p2: [-160 + wind * 0.8, -560],
        baseWidth: 20,
        leaves: [
          { t: 0.35, angle: -0.6, length: 56, width: 17, brightness: 0.75, phase: 0.2 },
          { t: 0.55, angle: 0.55, length: 62, width: 19, brightness: 0.88, phase: 1.0 },
          { t: 0.74, angle: -0.5, length: 58, width: 18, brightness: 0.92, phase: 1.8 },
          { t: 0.9, angle: 0.42, length: 48, width: 15, brightness: 0.96, phase: 2.5 },
        ],
        flower: { r: 38, p: 6, ph: 0.4 },
      },
      {
        p0: [-35, -180],
        p1: [-150 + wind * 0.4, -270],
        p2: [-285 + wind * 1.1, -360],
        baseWidth: 12,
        leaves: [
          { t: 0.28, angle: -0.55, length: 48, width: 14, brightness: 0.78, phase: 0.5 },
          { t: 0.54, angle: 0.52, length: 54, width: 16, brightness: 0.9, phase: 1.4 },
          { t: 0.82, angle: -0.45, length: 46, width: 14, brightness: 0.94, phase: 2.3 },
        ],
        flower: { r: 32, p: 5, ph: 1.6 },
      },
      {
        p0: [-95, -360],
        p1: [-185 + wind * 0.5, -430],
        p2: [-270 + wind, -510],
        baseWidth: 8,
        leaves: [
          { t: 0.35, angle: -0.5, length: 42, width: 13, brightness: 0.82, phase: 0.9 },
          { t: 0.72, angle: 0.48, length: 46, width: 14, brightness: 0.92, phase: 2.0 },
        ],
        flower: { r: 26, p: 5, ph: 2.7 },
      },
      {
        p0: [-15, -70],
        p1: [-120 + wind * 0.3, -110],
        p2: [-240 + wind * 0.8, -145],
        baseWidth: 9,
        leaves: [
          { t: 0.35, angle: -0.48, length: 44, width: 13, brightness: 0.72, phase: 0.7 },
          { t: 0.7, angle: 0.45, length: 48, width: 14, brightness: 0.86, phase: 1.9 },
        ],
        flower: { r: 28, p: 5, ph: 3.2 },
      },
    ],
    tSec
  );

  ctx.restore();

  // LEFT SIDE: Delicate sweeping branches, ferns & wildflowers framing the left edge
  ctx.save();
  ctx.translate(0, h * 0.96 + panY * 0.7);
  ctx.scale(scale, scale);

  drawBranchNetwork(
    ctx,
    [
      {
        p0: [-15, 30],
        p1: [45 + wind * 0.3, -190],
        p2: [145 + wind * 0.8, -430],
        baseWidth: 16,
        leaves: [
          { t: 0.32, angle: 0.6, length: 52, width: 16, brightness: 0.74, phase: 0.4 },
          { t: 0.56, angle: -0.55, length: 58, width: 18, brightness: 0.86, phase: 1.2 },
          { t: 0.8, angle: 0.48, length: 50, width: 15, brightness: 0.92, phase: 2.1 },
        ],
        flower: { r: 34, p: 6, ph: 1.1 },
      },
      {
        p0: [35, -150],
        p1: [125 + wind * 0.4, -220],
        p2: [235 + wind, -280],
        baseWidth: 10,
        leaves: [
          { t: 0.32, angle: 0.55, length: 44, width: 13, brightness: 0.78, phase: 0.8 },
          { t: 0.68, angle: -0.48, length: 48, width: 15, brightness: 0.9, phase: 1.7 },
        ],
        flower: { r: 28, p: 5, ph: 2.4 },
      },
      {
        p0: [10, -40],
        p1: [95 + wind * 0.3, -75],
        p2: [185 + wind * 0.7, -110],
        baseWidth: 7,
        leaves: [
          { t: 0.45, angle: 0.48, length: 38, width: 11, brightness: 0.76, phase: 1.3 },
          { t: 0.8, angle: -0.42, length: 40, width: 12, brightness: 0.88, phase: 2.6 },
        ],
        flower: { r: 24, p: 5, ph: 0.6 },
      },
    ],
    tSec
  );

  ctx.restore();
}

function drawEdgeLotus(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  tSec: number
) {
  const scale = Math.min(w / 620, h / 520) * 0.95;
  const wind = Math.sin(tSec * 0.7) * 8;

  // Right-edge giant lotus
  ctx.save();
  ctx.translate(w * 0.84, h * 0.92);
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
    const sway = Math.sin(tSec * 1.0 + idx) * 0.025;
    drawShadedLeaf(ctx, cx, cy, -Math.PI / 2 + angle + sway, len, width, 0.86);
  });
  [-0.92, -0.46, 0, 0.46, 0.92].forEach((angle, idx) => {
    const len = 130 - Math.abs(angle) * 24;
    const width = 26;
    const sway = Math.sin(tSec * 1.2 + idx + 1) * 0.025;
    drawShadedLeaf(ctx, cx, cy + 8, -Math.PI / 2 + angle + sway, len, width, 1.05);
  });

  ctx.restore();

  // Left-edge smaller companion lotus
  ctx.save();
  ctx.translate(w * 0.14, h * 0.95);
  ctx.scale(scale * 0.72, scale * 0.72);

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
    const sway = Math.sin(tSec * 1.1 + idx) * 0.025;
    drawShadedLeaf(ctx, wind * 0.5, -172, -Math.PI / 2 + angle + sway, len, width, 0.92);
  });

  ctx.restore();
}

export default function AmbientAsciiWorld({
  theme = 'sanctuary',
  opacity = 0.55,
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
    let targetScroll = window.scrollY;
    let currentScroll = window.scrollY;

    const onPointerMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };
    const onPointerLeave = () => {
      pointer.active = false;
    };
    const onScroll = () => {
      targetScroll = window.scrollY;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('scroll', onScroll, { passive: true });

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

      currentScroll += (targetScroll - currentScroll) * 0.12;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - h);
      const scrollRatio = Math.max(0, Math.min(1, currentScroll / maxScroll));

      offCtx.setTransform(1, 0, 0, 1, 0, 0);
      offCtx.fillStyle = '#000000';
      offCtx.fillRect(0, 0, cols, rows);

      const tSec = reducedMotion ? 0 : now * 0.001;
      if (theme === 'lotus') {
        drawEdgeLotus(offCtx, cols, rows, tSec);
      } else {
        drawSanctuaryEdges(offCtx, cols, rows, tSec, scrollRatio);
      }

      const imgData = offCtx.getImageData(0, 0, cols, rows).data;
      const ramp = theme === 'lotus' ? NUMERIC_RAMP : ASCII_RAMP;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.font = '10px "IBM Plex Mono", ui-monospace, monospace';
      ctx.textBaseline = 'top';

      // Keep center reading column completely clean so ASCII never competes with content
      const isNarrow = w < 768;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = (r * cols + c) * 4;
          const lum = imgData[idx];
          if (lum < 14) continue;

          const px = c * cellW;
          const py = r * cellH;

          // Horizontal distance from center (0 at center, 1 at left/right viewport edges)
          const centerDistNorm = Math.abs(px - w * 0.5) / (w * 0.5);
          const edgeMask = isNarrow
            ? smoothstep(0.55, 0.98, centerDistNorm) * 0.45
            : smoothstep(0.32, 0.68, centerDistNorm);

          if (edgeMask <= 0.01) continue;

          const norm = lum / 255;
          const charIdx = Math.min(ramp.length - 1, Math.floor(norm * (ramp.length - 1)));
          const ch = ramp[charIdx];
          if (ch === ' ') continue;

          let alpha = (0.14 + norm * 0.62) * opacity * edgeMask;

          if (pointer.active) {
            const pDist = Math.hypot(pointer.x - px, pointer.y - py);
            if (pDist < 120) {
              alpha = Math.min(0.85, alpha + (1 - pDist / 120) * 0.22 * edgeMask);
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
      window.removeEventListener('scroll', onScroll);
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
