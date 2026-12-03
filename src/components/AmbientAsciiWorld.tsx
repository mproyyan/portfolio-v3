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

interface StemFlowerSpec {
  baseX: number; // relative to right-side bouquet origin
  leanX: number; // horizontal curve at tip
  height: number; // stem height
  kind: 'star' | 'cup' | 'lotus' | 'bud';
  size: number;
  petals?: number;
  phase: number;
  speed: number;
  brightness: number;
  leaves: Array<{ t: number; side: 1 | -1; len: number }>;
}

const BOUQUET_STEMS: StemFlowerSpec[] = [
  // Tallest centerpiece blooms
  {
    baseX: -85,
    leanX: -65,
    height: 560,
    kind: 'lotus',
    size: 72,
    phase: 0.2,
    speed: 0.95,
    brightness: 1.0,
    leaves: [
      { t: 0.28, side: -1, len: 75 },
      { t: 0.52, side: 1, len: 65 },
      { t: 0.74, side: -1, len: 50 },
    ],
  },
  {
    baseX: -40,
    leanX: 35,
    height: 520,
    kind: 'star',
    size: 46,
    petals: 7,
    phase: 1.4,
    speed: 1.05,
    brightness: 0.95,
    leaves: [
      { t: 0.34, side: 1, len: 68 },
      { t: 0.62, side: -1, len: 54 },
    ],
  },
  {
    baseX: -125,
    leanX: -135,
    height: 470,
    kind: 'cup',
    size: 62,
    phase: 2.3,
    speed: 0.88,
    brightness: 0.92,
    leaves: [
      { t: 0.3, side: -1, len: 70 },
      { t: 0.58, side: 1, len: 58 },
    ],
  },
  // Mid-height fanning flowers
  {
    baseX: -10,
    leanX: -18,
    height: 430,
    kind: 'cup',
    size: 56,
    phase: 0.8,
    speed: 1.15,
    brightness: 0.9,
    leaves: [
      { t: 0.38, side: 1, len: 60 },
      { t: 0.68, side: -1, len: 46 },
    ],
  },
  {
    baseX: -155,
    leanX: -175,
    height: 380,
    kind: 'star',
    size: 40,
    petals: 6,
    phase: 3.1,
    speed: 1.0,
    brightness: 0.95,
    leaves: [
      { t: 0.32, side: -1, len: 64 },
      { t: 0.65, side: 1, len: 48 },
    ],
  },
  {
    baseX: -65,
    leanX: -95,
    height: 355,
    kind: 'star',
    size: 38,
    petals: 5,
    phase: 1.9,
    speed: 1.2,
    brightness: 0.88,
    leaves: [{ t: 0.42, side: -1, len: 55 }],
  },
  {
    baseX: -25,
    leanX: 55,
    height: 340,
    kind: 'lotus',
    size: 54,
    phase: 2.7,
    speed: 0.92,
    brightness: 0.9,
    leaves: [
      { t: 0.35, side: 1, len: 58 },
      { t: 0.64, side: -1, len: 44 },
    ],
  },
  // Lower & foreground blooms & buds
  {
    baseX: -185,
    leanX: -140,
    height: 280,
    kind: 'cup',
    size: 48,
    phase: 0.5,
    speed: 1.1,
    brightness: 0.85,
    leaves: [{ t: 0.4, side: -1, len: 54 }],
  },
  {
    baseX: -105,
    leanX: -45,
    height: 255,
    kind: 'bud',
    size: 36,
    phase: 3.6,
    speed: 1.25,
    brightness: 0.86,
    leaves: [{ t: 0.45, side: 1, len: 48 }],
  },
  {
    baseX: -50,
    leanX: -115,
    height: 225,
    kind: 'star',
    size: 34,
    petals: 6,
    phase: 1.1,
    speed: 1.18,
    brightness: 0.92,
    leaves: [{ t: 0.4, side: -1, len: 45 }],
  },
  {
    baseX: -140,
    leanX: -200,
    height: 210,
    kind: 'bud',
    size: 34,
    phase: 2.2,
    speed: 1.08,
    brightness: 0.82,
    leaves: [{ t: 0.38, side: -1, len: 50 }],
  },
  {
    baseX: -15,
    leanX: -55,
    height: 175,
    kind: 'cup',
    size: 42,
    phase: 4.0,
    speed: 1.12,
    brightness: 0.84,
    leaves: [{ t: 0.45, side: 1, len: 42 }],
  },
];

function drawRightSideBouquet(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  tSec: number
) {
  const scale = Math.max(w / 1280, h / 720);

  ctx.save();
  ctx.translate(w, h + 12);
  ctx.scale(scale, scale);

  BOUQUET_STEMS.forEach((stem) => {
    const swayTip =
      Math.sin(tSec * stem.speed + stem.phase) * 18 +
      Math.sin(tSec * stem.speed * 1.7 + stem.phase) * 5;
    const swayMid = swayTip * 0.42;

    const p0: [number, number] = [stem.baseX, 0];
    const p1: [number, number] = [
      stem.baseX + stem.leanX * 0.4 + swayMid,
      -stem.height * 0.52,
    ];
    const p2: [number, number] = [stem.baseX + stem.leanX + swayTip, -stem.height];

    // Draw slender curved stem
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    ctx.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]);
    ctx.strokeStyle = `rgb(${Math.round(165 * stem.brightness)},${Math.round(
      165 * stem.brightness
    )},${Math.round(165 * stem.brightness)})`;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Draw slender leaves along the stem
    stem.leaves.forEach((lf, lIdx) => {
      const [lx, ly] = quadBezierPoint(p0, p1, p2, lf.t);
      const ang = quadBezierAngle(p0, p1, p2, lf.t);
      const leafSway = Math.sin(tSec * (stem.speed + 0.3) + stem.phase + lIdx) * 0.08;
      drawSlenderLeaf(
        ctx,
        lx,
        ly,
        ang + lf.side * 0.65 + leafSway,
        lf.len,
        lf.len * 0.22,
        stem.brightness * 0.86
      );
    });

    // Draw flower head at stem tip
    const tipAngle = quadBezierAngle(p0, p1, p2, 0.98);
    if (stem.kind === 'star') {
      drawStarFlower(
        ctx,
        p2[0],
        p2[1],
        stem.size,
        stem.petals ?? 6,
        tSec * 0.18 + stem.phase
      );
    } else if (stem.kind === 'lotus') {
      drawLotusFlower(ctx, p2[0], p2[1], tipAngle, stem.size, stem.brightness);
    } else if (stem.kind === 'cup') {
      drawCupFlower(ctx, p2[0], p2[1], tipAngle, stem.size, stem.brightness);
    } else {
      // Bud
      drawSlenderLeaf(ctx, p2[0], p2[1], tipAngle, stem.size, stem.size * 0.32, stem.brightness);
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
      drawRightSideBouquet(offCtx, cols, rows, tSec);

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

          // Keep center & left content completely unobstructed; fade in cleanly on the right side
          const xNorm = px / w;
          const rightMask = isNarrow
            ? smoothstep(0.62, 0.96, xNorm) * 0.42
            : smoothstep(0.58, 0.84, xNorm);

          if (rightMask <= 0.01) continue;

          const norm = lum / 255;
          const charIdx = Math.min(ramp.length - 1, Math.floor(norm * (ramp.length - 1)));
          const ch = ramp[charIdx];
          if (ch === ' ') continue;

          let alpha = (0.18 + norm * 0.66) * opacity * rightMask;

          if (pointer.active) {
            const pDist = Math.hypot(pointer.x - px, pointer.y - py);
            if (pDist < 120) {
              alpha = Math.min(0.9, alpha + (1 - pDist / 120) * 0.25 * rightMask);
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
