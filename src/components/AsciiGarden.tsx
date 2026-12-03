import { useEffect, useRef, useState } from 'react';

export type SpecimenType = 'garden' | 'lotus' | 'bouquet' | 'fern' | 'canopy';
export type CharsetType = 'ascii' | 'numeric';

interface AsciiGardenProps {
  className?: string;
  specimen?: SpecimenType;
  charset?: CharsetType;
  showControls?: boolean;
}

const ASCII_RAMP = ' .,:;i1tfjrxnuvcz*#MW&8%B@$';
const NUMERIC_RAMP = ' .173459680';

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
  const shadow = Math.min(255, Math.round(38 * brightness));
  grad.addColorStop(0, `rgb(${shadow},${shadow},${shadow})`);
  grad.addColorStop(0.55, `rgb(${mid},${mid},${mid})`);
  grad.addColorStop(1, `rgb(${edge},${edge},${edge})`);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(length * 0.08, 0);
  ctx.bezierCurveTo(length * 0.35, -width * 0.9, length * 0.75, -width * 0.55, length, 0);
  ctx.strokeStyle = `rgba(255,255,255,${Math.min(0.85, 0.5 * brightness)})`;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.lineTo(length * 0.85, 0);
  ctx.strokeStyle = `rgba(255,255,255,${Math.min(0.6, 0.32 * brightness)})`;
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

  const r = radius * (1 + bloomBoost * 0.2);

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
    const tip = Math.min(255, Math.round(230 + bloomBoost * 25));
    grad.addColorStop(0, 'rgb(42,42,42)');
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
  ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = 'rgb(18,18,18)';
  ctx.fill();

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.14, Math.sin(a) * r * 0.14, 1.4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgb(255,255,255)';
    ctx.fill();
  }

  ctx.restore();
}

function drawLotusSpecimen(
  ctx: CanvasRenderingContext2D,
  tSec: number,
  wind: number,
  bloomBoost: number
) {
  // Slender stem rising from bottom
  ctx.beginPath();
  ctx.moveTo(0, 15);
  ctx.quadraticCurveTo(wind * 0.35, -65, wind * 0.6, -135);
  ctx.strokeStyle = 'rgb(190,190,190)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke();

  const cx = wind * 0.6;
  const cy = -145;

  // Pointed radiating lotus petals in 2 layers
  const backPetals = [-1.15, -0.72, -0.32, 0, 0.32, 0.72, 1.15];
  backPetals.forEach((angle, idx) => {
    const len = (108 - Math.abs(angle) * 24) * (1 + bloomBoost * 0.12);
    const w = 22 - Math.abs(angle) * 4;
    const sway = Math.sin(tSec * 1.1 + idx) * 0.03;
    drawShadedLeaf(ctx, cx, cy, -Math.PI / 2 + angle + sway, len, w, 0.85);
  });

  const frontPetals = [-0.95, -0.48, 0, 0.48, 0.95];
  frontPetals.forEach((angle, idx) => {
    const len = (88 - Math.abs(angle) * 18) * (1 + bloomBoost * 0.14);
    const w = 20;
    const sway = Math.sin(tSec * 1.3 + idx + 1) * 0.03;
    drawShadedLeaf(ctx, cx, cy + 6, -Math.PI / 2 + angle + sway, len, w, 1.08);
  });
}

function drawFernSpecimen(
  ctx: CanvasRenderingContext2D,
  tSec: number,
  wind: number,
  bloomBoost: number
) {
  const fronds = [
    { baseX: -25, lean: -70, height: 240, leaflets: 11 },
    { baseX: 0, lean: 10, height: 275, leaflets: 13 },
    { baseX: 30, lean: 85, height: 220, leaflets: 10 },
  ];

  fronds.forEach((f, fIdx) => {
    const p0: [number, number] = [f.baseX, 12];
    const p1: [number, number] = [f.baseX + f.lean * 0.4 + wind * 0.4, -f.height * 0.55];
    const p2: [number, number] = [f.baseX + f.lean + wind, -f.height];

    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    ctx.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]);
    ctx.strokeStyle = 'rgb(175,175,175)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();

    for (let i = 2; i <= f.leaflets; i++) {
      const t = i / (f.leaflets + 1);
      const [lx, ly] = quadBezierPoint(p0, p1, p2, t);
      const ang = quadBezierAngle(p0, p1, p2, t);
      const size = (1 - t * 0.55) * 44;
      const sway = Math.sin(tSec * 1.3 + i * 0.4 + fIdx) * 0.06;
      const bright = 0.78 + bloomBoost * 0.25;

      drawShadedLeaf(ctx, lx, ly, ang - 0.85 + sway, size, size * 0.28, bright);
      drawShadedLeaf(ctx, lx, ly, ang + 0.85 - sway, size, size * 0.28, bright * 0.92);
    }
  });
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

function drawBranchAndBlossoms(
  ctx: CanvasRenderingContext2D,
  tSec: number,
  wind: number,
  ptrVirtX: number,
  ptrVirtY: number,
  dense: boolean
) {
  const branches: Array<{
    p0: [number, number];
    p1: [number, number];
    p2: [number, number];
    baseWidth: number;
  }> = [
    { p0: [-10, 12], p1: [14 + wind * 0.3, -155], p2: [-20 + wind, -300], baseWidth: 11 },
    { p0: [0, -110], p1: [-80 + wind * 0.4, -155], p2: [-155 + wind * 1.1, -215], baseWidth: 6.5 },
    { p0: [4, -140], p1: [74 + wind * 0.4, -182], p2: [130 + wind * 0.9, -240], baseWidth: 6 },
  ];

  if (dense) {
    branches.push({
      p0: [-6, -55],
      p1: [-95 + wind * 0.3, -85],
      p2: [-165 + wind * 0.8, -115],
      baseWidth: 4.5,
    });
  }

  branches.forEach((b) => {
    const steps = 26;
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      const [x0, y0] = quadBezierPoint(b.p0, b.p1, b.p2, t0);
      const [x1, y1] = quadBezierPoint(b.p0, b.p1, b.p2, t1);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.strokeStyle = `rgb(${155 + t0 * 60},${155 + t0 * 60},${155 + t0 * 60})`;
      ctx.lineWidth = Math.max(1.5, b.baseWidth * (1 - t0 * 0.75));
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  });

  const leavesByBranch = [
    [
      { t: 0.34, angle: -0.65, length: 44, width: 14, brightness: 0.75, phase: 0.1 },
      { t: 0.46, angle: 0.58, length: 50, width: 16, brightness: 0.86, phase: 0.8 },
      { t: 0.58, angle: -0.72, length: 52, width: 17, brightness: 0.92, phase: 1.5 },
      { t: 0.7, angle: 0.52, length: 46, width: 15, brightness: 0.8, phase: 2.2 },
      { t: 0.82, angle: -0.48, length: 40, width: 13, brightness: 0.95, phase: 2.9 },
      { t: 0.92, angle: 0.35, length: 34, width: 11, brightness: 0.88, phase: 3.4 },
    ],
    [
      { t: 0.28, angle: -0.6, length: 38, width: 13, brightness: 0.76, phase: 0.4 },
      { t: 0.45, angle: 0.62, length: 46, width: 15, brightness: 0.88, phase: 1.1 },
      { t: 0.64, angle: -0.55, length: 42, width: 14, brightness: 0.92, phase: 1.9 },
      { t: 0.82, angle: 0.42, length: 36, width: 12, brightness: 0.84, phase: 2.6 },
    ],
    [
      { t: 0.25, angle: 0.65, length: 42, width: 14, brightness: 0.74, phase: 0.7 },
      { t: 0.48, angle: -0.58, length: 48, width: 15, brightness: 0.86, phase: 1.4 },
      { t: 0.68, angle: 0.5, length: 40, width: 13, brightness: 0.94, phase: 2.1 },
      { t: 0.86, angle: -0.4, length: 32, width: 11, brightness: 0.82, phase: 3.0 },
    ],
    [
      { t: 0.35, angle: -0.5, length: 34, width: 11, brightness: 0.8, phase: 0.9 },
      { t: 0.68, angle: 0.45, length: 36, width: 12, brightness: 0.9, phase: 1.8 },
    ],
  ];

  branches.forEach((b, bIdx) => {
    (leavesByBranch[bIdx] || []).forEach((leaf) => {
      const [lx, ly] = quadBezierPoint(b.p0, b.p1, b.p2, leaf.t);
      const bAngle = quadBezierAngle(b.p0, b.p1, b.p2, leaf.t);
      const leafSway = Math.sin(tSec * 1.4 + leaf.phase) * 0.09;
      const dist = Math.hypot(ptrVirtX - lx, ptrVirtY - ly);
      const hoverBoost = dist < 80 ? (1 - dist / 80) * 0.35 : 0;

      drawShadedLeaf(
        ctx,
        lx,
        ly,
        bAngle + leaf.angle + leafSway,
        leaf.length,
        leaf.width,
        Math.min(1.25, leaf.brightness + hoverBoost)
      );
    });
  });

  const flowers = [
    { branchIdx: 0, t: 0.96, petals: 6, radius: 34, phase: 0.3 },
    { branchIdx: 1, t: 0.94, petals: 5, radius: 28, phase: 1.7 },
    { branchIdx: 2, t: 0.92, petals: 5, radius: 30, phase: 2.8 },
    { branchIdx: 0, t: 0.62, petals: 5, radius: 22, phase: 4.1 },
  ];
  if (dense) {
    flowers.push({ branchIdx: 3, t: 0.95, petals: 5, radius: 24, phase: 2.2 });
  }

  flowers.forEach((fl) => {
    const b = branches[fl.branchIdx];
    if (!b) return;
    const [fx, fy] = quadBezierPoint(b.p0, b.p1, b.p2, fl.t);
    const dist = Math.hypot(ptrVirtX - fx, ptrVirtY - fy);
    const bloomBoost = dist < 85 ? 1 - dist / 85 : 0;
    const rot = Math.sin(tSec * 0.9 + fl.phase) * 0.12 + fl.phase;
    drawShadedFlower(ctx, fx, fy, fl.radius, fl.petals, rot, bloomBoost);
  });
}

export default function AsciiGarden({
  className = '',
  specimen: initialSpecimen = 'garden',
  charset: initialCharset = 'ascii',
  showControls = false,
}: AsciiGardenProps) {
  const [activeSpecimen, setActiveSpecimen] = useState<SpecimenType>(initialSpecimen);
  const [activeCharset, setActiveCharset] = useState<CharsetType>(initialCharset);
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

    let rafId = 0;
    let lastFrameTime = 0;

    const render = (now: number) => {
      rafId = window.requestAnimationFrame(render);
      if (now - lastFrameTime < 45) return;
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

      const cellW = 6;
      const cellH = 10;
      const cols = Math.max(32, Math.floor(rect.width / cellW));
      const rows = Math.max(20, Math.floor(rect.height / cellH));

      if (offscreen.width !== cols || offscreen.height !== rows) {
        offscreen.width = cols;
        offscreen.height = rows;
      }

      offCtx.setTransform(1, 0, 0, 1, 0, 0);
      offCtx.fillStyle = '#000000';
      offCtx.fillRect(0, 0, cols, rows);

      const scale = Math.min(cols / 380, rows / 330);
      const anchorX = activeSpecimen === 'garden' ? cols * 0.66 : cols * 0.52;
      const anchorY = rows * 1.01;

      const tSec = reducedMotion ? 0 : now * 0.001;
      const wind = reducedMotion ? 0 : Math.sin(tSec * 0.75) * 8 + Math.sin(tSec * 1.35) * 3;

      const ptr = pointerRef.current;
      const ptrVirtX = ptr.active ? ((ptr.x / rect.width) * cols - anchorX) / scale : -9999;
      const ptrVirtY = ptr.active ? ((ptr.y / rect.height) * rows - anchorY) / scale : -9999;
      const centerDist = Math.hypot(ptrVirtX, ptrVirtY + 140);
      const globalBloom = ptr.active && centerDist < 120 ? 1 - centerDist / 120 : 0;

      offCtx.save();
      offCtx.translate(anchorX, anchorY);
      offCtx.scale(scale, scale);

      if (activeSpecimen === 'garden') {
        // Main flowering branch
        drawBranchAndBlossoms(offCtx, tSec, wind, ptrVirtX, ptrVirtY, true);
        // Companion lotus nestled lower-left
        offCtx.save();
        offCtx.translate(-175, 10);
        offCtx.scale(0.62, 0.62);
        drawLotusSpecimen(offCtx, tSec + 1.2, wind * 0.7, globalBloom);
        offCtx.restore();
        // Companion fern lower-right
        offCtx.save();
        offCtx.translate(125, 14);
        offCtx.scale(0.55, 0.55);
        drawFernSpecimen(offCtx, tSec + 0.5, wind * 0.6, globalBloom);
        offCtx.restore();
      } else if (activeSpecimen === 'lotus') {
        offCtx.scale(1.15, 1.15);
        drawLotusSpecimen(offCtx, tSec, wind, globalBloom);
      } else if (activeSpecimen === 'fern') {
        offCtx.scale(1.1, 1.1);
        drawFernSpecimen(offCtx, tSec, wind, globalBloom);
      } else if (activeSpecimen === 'bouquet') {
        drawBranchAndBlossoms(offCtx, tSec, wind, ptrVirtX, ptrVirtY, true);
      } else {
        drawBranchAndBlossoms(offCtx, tSec, wind, ptrVirtX, ptrVirtY, false);
      }

      offCtx.restore();

      const imgData = offCtx.getImageData(0, 0, cols, rows).data;
      const ramp = activeCharset === 'numeric' ? NUMERIC_RAMP : ASCII_RAMP;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rect.width, rect.height);
      ctx.font = '9.5px "IBM Plex Mono", ui-monospace, monospace';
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
          let alpha = 0.24 + norm * 0.72;
          if (ptr.active) {
            const pDist = Math.hypot(ptr.x - px, ptr.y - py);
            if (pDist < 105) {
              alpha = Math.min(1, alpha + (1 - pDist / 105) * 0.3);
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
  }, [activeSpecimen, activeCharset]);

  return (
    <div className={`relative h-full w-full ${className}`}>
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
        aria-label={`Interactive halftone ASCII ${activeSpecimen} illustration`}
        className="block h-full w-full"
      />

      {showControls && (
        <div className="pointer-events-auto absolute bottom-3 right-0 z-20 flex flex-wrap items-center gap-3 font-mono text-[11px] text-[#71717a]">
          {(['garden', 'lotus', 'fern', 'bouquet'] as const).map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => setActiveSpecimen(sp)}
              className={`cursor-pointer transition-colors ${
                activeSpecimen === sp ? 'text-white' : 'hover:text-[#a1a1aa]'
              }`}
            >
              {activeSpecimen === sp ? `[${sp}]` : sp}
            </button>
          ))}
          <span className="text-[#27272a]">|</span>
          <button
            type="button"
            onClick={() => setActiveCharset((c) => (c === 'ascii' ? 'numeric' : 'ascii'))}
            className="cursor-pointer transition-colors hover:text-white"
            title="Toggle character set"
          >
            {activeCharset === 'numeric' ? '[0-9]' : '[ascii]'}
          </button>
        </div>
      )}
    </div>
  );
}
