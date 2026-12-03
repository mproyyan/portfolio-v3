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
  const mid = Math.min(255, Math.round(110 * brightness));
  const shadow = Math.min(255, Math.round(35 * brightness));
  grad.addColorStop(0, `rgb(${shadow},${shadow},${shadow})`);
  grad.addColorStop(0.55, `rgb(${mid},${mid},${mid})`);
  grad.addColorStop(1, `rgb(${edge},${edge},${edge})`);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(length * 0.08, 0);
  ctx.bezierCurveTo(length * 0.35, -width * 0.9, length * 0.75, -width * 0.55, length, 0);
  ctx.strokeStyle = `rgba(255,255,255,${Math.min(0.85, 0.45 * brightness)})`;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.lineTo(length * 0.85, 0);
  ctx.strokeStyle = `rgba(255,255,255,${Math.min(0.55, 0.28 * brightness)})`;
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
  rotation: number,
  bloomBoost: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);

  const r = radius * (1 + bloomBoost * 0.18);

  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(r * 0.35, -r * 0.48, r * 0.95, -r * 0.42, r, 0);
    ctx.bezierCurveTo(r * 0.95, r * 0.42, r * 0.35, r * 0.48, 0, 0);
    ctx.closePath();

    const grad = ctx.createRadialGradient(r * 0.25, 0, 1, r * 0.55, 0, r * 0.85);
    const tip = Math.min(255, Math.round(235 + bloomBoost * 20));
    grad.addColorStop(0, 'rgb(40,40,40)');
    grad.addColorStop(0.65, 'rgb(145,145,145)');
    grad.addColorStop(1, `rgb(${tip},${tip},${tip})`);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = `rgba(255,255,255,${0.55 + bloomBoost * 0.35})`;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgb(16,16,16)';
  ctx.fill();

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.13, Math.sin(a) * r * 0.13, 1.4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgb(255,255,255)';
    ctx.fill();
  }

  ctx.restore();
}

function drawSanctuaryWorld(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  tSec: number,
  scrollRatio: number
) {
  // Virtual world: 1200 x 900, scrolled gently from canopy (top) to meadow/roots (bottom)
  const scale = Math.max(w / 1100, h / 650);
  const wind = Math.sin(tSec * 0.65) * 14 + Math.sin(tSec * 1.25) * 5;
  const panY = -scrollRatio * 220;

  ctx.save();
  ctx.translate(w * 0.54, h * 0.92 + panY);
  ctx.scale(scale, scale);

  // 1. Monumental ancient tree curving from lower-right across the sky
  const branches: Array<{
    p0: [number, number];
    p1: [number, number];
    p2: [number, number];
    baseWidth: number;
    leaves: Array<{ t: number; angle: number; length: number; width: number; brightness: number; phase: number }>;
  }> = [
    {
      // Main sweeping trunk
      p0: [240, 120],
      p1: [170 + wind * 0.25, -210],
      p2: [40 + wind * 0.7, -560],
      baseWidth: 26,
      leaves: [
        { t: 0.42, angle: -0.65, length: 68, width: 22, brightness: 0.7, phase: 0.2 },
        { t: 0.56, angle: 0.55, length: 74, width: 24, brightness: 0.82, phase: 0.9 },
        { t: 0.72, angle: -0.58, length: 70, width: 22, brightness: 0.9, phase: 1.6 },
        { t: 0.86, angle: 0.45, length: 62, width: 19, brightness: 0.95, phase: 2.3 },
        { t: 0.95, angle: -0.35, length: 52, width: 16, brightness: 0.88, phase: 3.1 },
      ],
    },
    {
      // Grand left-reaching bough (stretches over hero & content)
      p0: [165, -160],
      p1: [-60 + wind * 0.4, -270],
      p2: [-340 + wind * 1.1, -380],
      baseWidth: 15,
      leaves: [
        { t: 0.22, angle: -0.6, length: 60, width: 18, brightness: 0.74, phase: 0.5 },
        { t: 0.38, angle: 0.55, length: 66, width: 20, brightness: 0.85, phase: 1.2 },
        { t: 0.54, angle: -0.52, length: 64, width: 20, brightness: 0.92, phase: 1.9 },
        { t: 0.7, angle: 0.48, length: 58, width: 18, brightness: 0.88, phase: 2.7 },
        { t: 0.85, angle: -0.45, length: 50, width: 15, brightness: 0.96, phase: 3.4 },
      ],
    },
    {
      // Upper left crown branch
      p0: [105, -340],
      p1: [-40 + wind * 0.5, -430],
      p2: [-210 + wind * 1.2, -520],
      baseWidth: 11,
      leaves: [
        { t: 0.3, angle: -0.55, length: 54, width: 16, brightness: 0.8, phase: 0.8 },
        { t: 0.55, angle: 0.5, length: 58, width: 17, brightness: 0.9, phase: 1.7 },
        { t: 0.8, angle: -0.42, length: 48, width: 14, brightness: 0.95, phase: 2.5 },
      ],
    },
    {
      // Right sweeping bough
      p0: [175, -190],
      p1: [285 + wind * 0.4, -290],
      p2: [410 + wind * 0.9, -390],
      baseWidth: 13,
      leaves: [
        { t: 0.25, angle: 0.6, length: 58, width: 18, brightness: 0.75, phase: 0.3 },
        { t: 0.48, angle: -0.55, length: 62, width: 19, brightness: 0.88, phase: 1.1 },
        { t: 0.72, angle: 0.45, length: 52, width: 16, brightness: 0.92, phase: 2.0 },
        { t: 0.9, angle: -0.35, length: 42, width: 13, brightness: 0.85, phase: 2.9 },
      ],
    },
    {
      // Lower-left secondary branch
      p0: [195, -60],
      p1: [10 + wind * 0.3, -110],
      p2: [-190 + wind * 0.8, -165],
      baseWidth: 9,
      leaves: [
        { t: 0.3, angle: -0.5, length: 48, width: 14, brightness: 0.72, phase: 0.6 },
        { t: 0.6, angle: 0.48, length: 52, width: 15, brightness: 0.84, phase: 1.5 },
        { t: 0.85, angle: -0.4, length: 42, width: 13, brightness: 0.9, phase: 2.4 },
      ],
    },
  ];

  // Draw gnarled roots & trunks
  branches.forEach((b) => {
    const steps = 28;
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      const [x0, y0] = quadBezierPoint(b.p0, b.p1, b.p2, t0);
      const [x1, y1] = quadBezierPoint(b.p0, b.p1, b.p2, t1);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.strokeStyle = `rgb(${145 + t0 * 70},${145 + t0 * 70},${145 + t0 * 70})`;
      ctx.lineWidth = Math.max(2, b.baseWidth * (1 - t0 * 0.72));
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  });

  // Draw hanging willow tendrils from the grand bough
  for (let i = 0; i < 6; i++) {
    const t = 0.25 + i * 0.13;
    const [sx, sy] = quadBezierPoint(branches[1].p0, branches[1].p1, branches[1].p2, t);
    const len = 70 + (i % 3) * 35;
    const sway = Math.sin(tSec * 1.1 + i) * 14;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(sx + sway * 0.5, sy + len * 0.5, sx + sway, sy + len);
    ctx.strokeStyle = 'rgba(160,160,160,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Draw leaves
  branches.forEach((b) => {
    b.leaves.forEach((leaf) => {
      const [lx, ly] = quadBezierPoint(b.p0, b.p1, b.p2, leaf.t);
      const ang = quadBezierAngle(b.p0, b.p1, b.p2, leaf.t);
      const sway = Math.sin(tSec * 1.3 + leaf.phase) * 0.08;
      drawShadedLeaf(ctx, lx, ly, ang + leaf.angle + sway, leaf.length, leaf.width, leaf.brightness);
    });
  });

  // Draw grand blossoms on branch tips & junctions
  const blossoms = [
    { b: 0, t: 0.96, r: 46, p: 6, ph: 0.2 },
    { b: 1, t: 0.95, r: 44, p: 6, ph: 1.4 },
    { b: 1, t: 0.55, r: 30, p: 5, ph: 2.3 },
    { b: 2, t: 0.94, r: 38, p: 5, ph: 3.1 },
    { b: 3, t: 0.94, r: 40, p: 6, ph: 0.9 },
    { b: 4, t: 0.92, r: 32, p: 5, ph: 2.8 },
  ];
  blossoms.forEach((fl) => {
    const br = branches[fl.b];
    const [fx, fy] = quadBezierPoint(br.p0, br.p1, br.p2, fl.t);
    const rot = Math.sin(tSec * 0.8 + fl.ph) * 0.1 + fl.ph;
    drawShadedFlower(ctx, fx, fy, fl.r, fl.p, rot, 0.15);
  });

  // 2. Meadow of tall wildflowers & reeds along the bottom-left / bottom-center
  const reeds = [
    { x: -460, h: 170, lean: -25, hasFlower: true, r: 24 },
    { x: -395, h: 130, lean: 15, hasFlower: false, r: 0 },
    { x: -320, h: 210, lean: -18, hasFlower: true, r: 30 },
    { x: -245, h: 150, lean: 22, hasFlower: true, r: 22 },
    { x: -165, h: 185, lean: -10, hasFlower: false, r: 0 },
    { x: -85, h: 140, lean: 18, hasFlower: true, r: 26 },
  ];

  reeds.forEach((rd, idx) => {
    const p0: [number, number] = [rd.x, 140];
    const p1: [number, number] = [rd.x + rd.lean * 0.4 + wind * 0.3, 140 - rd.h * 0.5];
    const p2: [number, number] = [rd.x + rd.lean + wind * 0.8, 140 - rd.h];
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    ctx.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]);
    ctx.strokeStyle = 'rgb(135,135,135)';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Small leaves along stem
    const [lx, ly] = quadBezierPoint(p0, p1, p2, 0.5);
    drawShadedLeaf(ctx, lx, ly, -1.1, 36, 10, 0.72);
    drawShadedLeaf(ctx, lx, ly, -2.0, 32, 9, 0.65);

    if (rd.hasFlower) {
      drawShadedFlower(ctx, p2[0], p2[1], rd.r, 5, tSec * 0.25 + idx, 0.1);
    }
  });

  // 3. Drifting fireflies / nocturnal pollen motes
  for (let i = 0; i < 24; i++) {
    const mx = ((i * 197) % 1000) - 520 + Math.sin(tSec * 0.5 + i) * 18;
    const my = -((i * 131 + tSec * 14) % 620);
    const pulse = 0.4 + 0.6 * Math.abs(Math.sin(tSec * 1.4 + i * 0.7));
    ctx.beginPath();
    ctx.arc(mx, my, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,255,255,${pulse.toFixed(2)})`;
    ctx.fill();
  }

  ctx.restore();
}

function drawMonumentalLotus(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  tSec: number
) {
  const scale = Math.min(w / 520, h / 480) * 1.1;
  const wind = Math.sin(tSec * 0.7) * 10;

  ctx.save();
  ctx.translate(w * 0.56, h * 0.88);
  ctx.scale(scale, scale);

  // Slender tall stem
  ctx.beginPath();
  ctx.moveTo(0, 80);
  ctx.quadraticCurveTo(wind * 0.35, -80, wind * 0.7, -210);
  ctx.strokeStyle = 'rgb(185,185,185)';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.stroke();

  const cx = wind * 0.7;
  const cy = -220;

  const backPetals = [-1.2, -0.78, -0.36, 0, 0.36, 0.78, 1.2];
  backPetals.forEach((angle, idx) => {
    const len = 175 - Math.abs(angle) * 34;
    const width = 34 - Math.abs(angle) * 6;
    const sway = Math.sin(tSec * 1.0 + idx) * 0.025;
    drawShadedLeaf(ctx, cx, cy, -Math.PI / 2 + angle + sway, len, width, 0.85);
  });

  const frontPetals = [-0.96, -0.48, 0, 0.48, 0.96];
  frontPetals.forEach((angle, idx) => {
    const len = 142 - Math.abs(angle) * 26;
    const width = 30;
    const sway = Math.sin(tSec * 1.2 + idx + 1) * 0.025;
    drawShadedLeaf(ctx, cx, cy + 10, -Math.PI / 2 + angle + sway, len, width, 1.08);
  });

  ctx.restore();
}

export default function AmbientAsciiWorld({
  theme = 'sanctuary',
  opacity = 0.78,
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
        drawMonumentalLotus(offCtx, cols, rows, tSec);
      } else {
        drawSanctuaryWorld(offCtx, cols, rows, tSec, scrollRatio);
      }

      const imgData = offCtx.getImageData(0, 0, cols, rows).data;
      const ramp = theme === 'lotus' ? NUMERIC_RAMP : ASCII_RAMP;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.font = '10px "IBM Plex Mono", ui-monospace, monospace';
      ctx.textBaseline = 'top';

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = (r * cols + c) * 4;
          const lum = imgData[idx];
          if (lum < 14) continue;

          const norm = lum / 255;
          const charIdx = Math.min(ramp.length - 1, Math.floor(norm * (ramp.length - 1)));
          const ch = ramp[charIdx];
          if (ch === ' ') continue;

          const px = c * cellW;
          const py = r * cellH;
          let alpha = (0.18 + norm * 0.68) * opacity;

          if (pointer.active) {
            const pDist = Math.hypot(pointer.x - px, pointer.y - py);
            if (pDist < 130) {
              alpha = Math.min(0.95, alpha + (1 - pDist / 130) * 0.32);
            }
          }

          ctx.fillStyle = `rgba(245, 245, 245, ${alpha.toFixed(2)})`;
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
