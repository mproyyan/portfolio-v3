import { useEffect, useRef } from 'react';

interface AsciiGardenProps {
  className?: string;
  variant?: 'hero' | 'compact';
}

const RAMP = ' .,:;+*#%@';

interface LeafSpec {
  t: number; // position along branch 0..1
  angle: number;
  length: number;
  width: number;
  side: 1 | -1;
  brightness: number;
  phase: number;
}

interface FlowerSpec {
  branchIdx: number;
  t: number;
  petals: number;
  radius: number;
  phase: number;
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

  // Leaf silhouette
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(length * 0.3, -width, length * 0.75, -width * 0.65, length, 0);
  ctx.bezierCurveTo(length * 0.75, width * 0.65, length * 0.3, width, 0, 0);
  ctx.closePath();

  const grad = ctx.createLinearGradient(0, -width * 0.6, length, width * 0.6);
  const edge = Math.round(210 * brightness);
  const mid = Math.round(95 * brightness);
  const shadow = Math.round(35 * brightness);
  grad.addColorStop(0, `rgb(${shadow},${shadow},${shadow})`);
  grad.addColorStop(0.55, `rgb(${mid},${mid},${mid})`);
  grad.addColorStop(1, `rgb(${edge},${edge},${edge})`);
  ctx.fillStyle = grad;
  ctx.fill();

  // Subtle bright rim highlight on one side
  ctx.beginPath();
  ctx.moveTo(length * 0.08, 0);
  ctx.bezierCurveTo(length * 0.35, -width * 0.92, length * 0.75, -width * 0.58, length, 0);
  ctx.strokeStyle = `rgba(255,255,255,${0.45 * brightness})`;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Central midrib vein
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.lineTo(length * 0.85, 0);
  ctx.strokeStyle = `rgba(255,255,255,${0.32 * brightness})`;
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

  const r = radius * (1 + bloomBoost * 0.22);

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
    const tip = Math.min(255, Math.round(225 + bloomBoost * 30));
    grad.addColorStop(0, 'rgb(45,45,45)');
    grad.addColorStop(0.65, 'rgb(140,140,140)');
    grad.addColorStop(1, `rgb(${tip},${tip},${tip})`);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = `rgba(255,255,255,${0.55 + bloomBoost * 0.35})`;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.restore();
  }

  // Dark center + bright stamen dots
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = 'rgb(18,18,18)';
  ctx.fill();

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const sx = Math.cos(a) * r * 0.14;
    const sy = Math.sin(a) * r * 0.14;
    ctx.beginPath();
    ctx.arc(sx, sy, 1.4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgb(255,255,255)';
    ctx.fill();
  }

  ctx.restore();
}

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

export default function AsciiGarden({ className = '', variant = 'hero' }: AsciiGardenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: -9999,
    y: -9999,
    active: false,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const offscreen = document.createElement('canvas');
    const offCtx = offscreen.getContext('2d', { willReadFrequently: true });
    if (!offCtx) return;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = mq.matches;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };
    mq.addEventListener('change', onMotionChange);

    // Deterministic botanical layout
    const leavesByBranch: LeafSpec[][] = [
      // Main central trunk leaves
      [
        { t: 0.35, angle: -0.65, length: 44, width: 14, side: -1, brightness: 0.72, phase: 0.1 },
        { t: 0.46, angle: 0.58, length: 50, width: 16, side: 1, brightness: 0.85, phase: 0.8 },
        { t: 0.58, angle: -0.72, length: 52, width: 17, side: -1, brightness: 0.9, phase: 1.5 },
        { t: 0.7, angle: 0.52, length: 46, width: 15, side: 1, brightness: 0.78, phase: 2.2 },
        { t: 0.82, angle: -0.48, length: 40, width: 13, side: -1, brightness: 0.95, phase: 2.9 },
        { t: 0.92, angle: 0.35, length: 34, width: 11, side: 1, brightness: 0.88, phase: 3.4 },
      ],
      // Left-sweeping branch
      [
        { t: 0.28, angle: -0.6, length: 38, width: 13, side: -1, brightness: 0.75, phase: 0.4 },
        { t: 0.45, angle: 0.62, length: 46, width: 15, side: 1, brightness: 0.88, phase: 1.1 },
        { t: 0.64, angle: -0.55, length: 42, width: 14, side: -1, brightness: 0.92, phase: 1.9 },
        { t: 0.82, angle: 0.42, length: 36, width: 12, side: 1, brightness: 0.82, phase: 2.6 },
      ],
      // Right-sweeping branch
      [
        { t: 0.25, angle: 0.65, length: 42, width: 14, side: 1, brightness: 0.7, phase: 0.7 },
        { t: 0.48, angle: -0.58, length: 48, width: 15, side: -1, brightness: 0.86, phase: 1.4 },
        { t: 0.68, angle: 0.5, length: 40, width: 13, side: 1, brightness: 0.94, phase: 2.1 },
        { t: 0.86, angle: -0.4, length: 32, width: 11, side: -1, brightness: 0.8, phase: 3.0 },
      ],
    ];

    const flowers: FlowerSpec[] = [
      { branchIdx: 0, t: 0.96, petals: 6, radius: 34, phase: 0.3 },
      { branchIdx: 1, t: 0.94, petals: 5, radius: 28, phase: 1.7 },
      { branchIdx: 2, t: 0.92, petals: 5, radius: 30, phase: 2.8 },
      { branchIdx: 0, t: 0.62, petals: 5, radius: 22, phase: 4.1 },
    ];

    let rafId = 0;
    let lastFrameTime = 0;

    const render = (now: number) => {
      rafId = window.requestAnimationFrame(render);

      // Throttle to ~24fps for calm, organic ASCII feel
      if (now - lastFrameTime < 42) return;
      lastFrameTime = now;

      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.floor(rect.width * dpr);
      const targetH = Math.floor(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      // Grid resolution: crisp dense halftone ASCII
      const cellW = variant === 'hero' ? 6.5 : 6;
      const cellH = variant === 'hero' ? 10.5 : 9.5;
      const cols = Math.max(40, Math.floor(rect.width / cellW));
      const rows = Math.max(24, Math.floor(rect.height / cellH));

      if (offscreen.width !== cols || offscreen.height !== rows) {
        offscreen.width = cols;
        offscreen.height = rows;
      }

      // Draw botanical scene into offscreen canvas at 3x scale for smooth gradients,
      // wait: drawing directly at `cols x rows` or 2x? Drawing directly at `cols x rows` is fast,
      // but 1px strokes at 100x50 can alias. Let's draw at 2x (`cols*2 x rows*2`)? Actually
      // `cols` is ~140, `rows` is ~65. Drawing at `cols x rows` with lineWidth 2-6 works great!
      offCtx.setTransform(1, 0, 0, 1, 0, 0);
      offCtx.fillStyle = '#000000';
      offCtx.fillRect(0, 0, cols, rows);

      // Scale factor from 400x360 virtual botanical coordinate space into offscreen (cols x rows)
      const scale = Math.min(cols / 380, rows / 340);
      offCtx.save();

      // Anchor bottom-right in hero, centered-right in compact
      const anchorX = variant === 'hero' ? cols * 0.68 : cols * 0.56;
      const anchorY = rows * 1.02;
      offCtx.translate(anchorX, anchorY);
      offCtx.scale(scale, scale);

      const tSec = reducedMotion ? 0 : now * 0.001;
      const wind = Math.sin(tSec * 0.75) * 8 + Math.sin(tSec * 1.35) * 3;

      // Pointer in virtual space for subtle illumination + bloom
      const ptr = pointerRef.current;
      const ptrVirtX = ptr.active ? ((ptr.x / rect.width) * cols - anchorX) / scale : -9999;
      const ptrVirtY = ptr.active ? ((ptr.y / rect.height) * rows - anchorY) / scale : -9999;

      // Define 3 organic branches in virtual coordinates (origin = (0,0) at bottom)
      const branches: Array<{
        p0: [number, number];
        p1: [number, number];
        p2: [number, number];
        baseWidth: number;
      }> = [
        {
          // Main ascending trunk
          p0: [-10, 10],
          p1: [12 + wind * 0.3, -150],
          p2: [-18 + wind, -295],
          baseWidth: 11,
        },
        {
          // Left sweeping branch
          p0: [0, -110],
          p1: [-75 + wind * 0.4, -155],
          p2: [-145 + wind * 1.1, -210],
          baseWidth: 6.5,
        },
        {
          // Right sweeping branch
          p0: [4, -140],
          p1: [70 + wind * 0.4, -180],
          p2: [125 + wind * 0.9, -235],
          baseWidth: 6,
        },
      ];

      // Draw shaded stems/branches
      branches.forEach((b) => {
        const steps = 28;
        for (let i = 0; i < steps; i++) {
          const t0 = i / steps;
          const t1 = (i + 1) / steps;
          const [x0, y0] = quadBezierPoint(b.p0, b.p1, b.p2, t0);
          const [x1, y1] = quadBezierPoint(b.p0, b.p1, b.p2, t1);
          const w = b.baseWidth * (1 - t0 * 0.75);

          offCtx.beginPath();
          offCtx.moveTo(x0, y0);
          offCtx.lineTo(x1, y1);
          offCtx.strokeStyle = `rgb(${155 + t0 * 60},${155 + t0 * 60},${155 + t0 * 60})`;
          offCtx.lineWidth = Math.max(1.5, w);
          offCtx.lineCap = 'round';
          offCtx.stroke();
        }
      });

      // Draw leaves along each branch
      branches.forEach((b, bIdx) => {
        const specs = leavesByBranch[bIdx] || [];
        specs.forEach((leaf) => {
          const [lx, ly] = quadBezierPoint(b.p0, b.p1, b.p2, leaf.t);
          const bAngle = quadBezierAngle(b.p0, b.p1, b.p2, leaf.t);
          const leafSway = reducedMotion ? 0 : Math.sin(tSec * 1.4 + leaf.phase) * 0.09;
          const dist = Math.hypot(ptrVirtX - lx, ptrVirtY - ly);
          const hoverBoost = dist < 75 ? (1 - dist / 75) * 0.35 : 0;

          drawShadedLeaf(
            offCtx,
            lx,
            ly,
            bAngle + leaf.angle + leafSway,
            leaf.length,
            leaf.width,
            Math.min(1.25, leaf.brightness + hoverBoost)
          );
        });
      });

      // Draw blossoms
      flowers.forEach((fl) => {
        const b = branches[fl.branchIdx];
        const [fx, fy] = quadBezierPoint(b.p0, b.p1, b.p2, fl.t);
        const dist = Math.hypot(ptrVirtX - fx, ptrVirtY - fy);
        const bloomBoost = dist < 85 ? 1 - dist / 85 : 0;
        const rot = (reducedMotion ? 0 : Math.sin(tSec * 0.9 + fl.phase) * 0.12) + fl.phase;
        drawShadedFlower(offCtx, fx, fy, fl.radius, fl.petals, rot, bloomBoost);
      });

      offCtx.restore();

      // Sample offscreen pixels and render halftone ASCII onto main canvas
      const imgData = offCtx.getImageData(0, 0, cols, rows).data;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rect.width, rect.height);
      ctx.font = `${variant === 'hero' ? 10 : 9}px "IBM Plex Mono", ui-monospace, monospace`;
      ctx.textBaseline = 'top';

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = (r * cols + c) * 4;
          const lum = imgData[idx]; // grayscale R channel 0..255
          if (lum < 14) continue;

          const norm = lum / 255;
          const charIdx = Math.min(RAMP.length - 1, Math.floor(norm * (RAMP.length - 1)));
          const ch = RAMP[charIdx];
          if (ch === ' ') continue;

          // Subtle cursor spotlight boost
          const px = c * cellW;
          const py = r * cellH;
          let alpha = 0.22 + norm * 0.72;
          if (ptr.active) {
            const pDist = Math.hypot(ptr.x - px, ptr.y - py);
            if (pDist < 110) {
              alpha = Math.min(1, alpha + (1 - pDist / 110) * 0.3);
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
      mq.removeEventListener('change', onMotionChange);
    };
  }, [variant]);

  return (
    <canvas
      ref={canvasRef}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointerRef.current = {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
          active: true,
        };
      }}
      onPointerLeave={() => {
        pointerRef.current.active = false;
      }}
      aria-label="Interactive halftone ASCII botanical illustration"
      className={`block h-full w-full ${className}`}
    />
  );
}
