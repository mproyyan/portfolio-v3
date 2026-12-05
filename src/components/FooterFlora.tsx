import { useEffect, useRef } from 'react';
import { SCENE_BRIGHTNESS } from '../config/sceneBrightness';

const RAMP = ' .,:;i1tfjrxnuvcz*#MW&8%B@$';

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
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

function quadAngle(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  t: number
): number {
  const dx = 2 * (1 - t) * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
  const dy = 2 * (1 - t) * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
  return Math.atan2(dy, dx);
}

function drawTinyLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  len: number,
  wid: number,
  lum: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(len * 0.3, -wid, len * 0.75, -wid * 0.6, len, 0);
  ctx.bezierCurveTo(len * 0.75, wid * 0.6, len * 0.3, wid, 0, 0);
  ctx.closePath();
  ctx.fillStyle = `rgb(${lum},${lum},${lum})`;
  ctx.fill();
  ctx.restore();
}

// 1. Fern frond with opposite serrated leaflets
function drawFernFrond(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  height: number,
  lean: number,
  sway: number
) {
  const p0: [number, number] = [x, baseY];
  const p1: [number, number] = [x + lean * 0.4 + sway * 0.4, baseY - height * 0.55];
  const p2: [number, number] = [x + lean + sway, baseY - height];

  ctx.beginPath();
  ctx.moveTo(p0[0], p0[1]);
  ctx.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]);
  ctx.strokeStyle = 'rgb(175,175,175)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  const pairs = 8;
  for (let i = 1; i <= pairs; i++) {
    const t = i / (pairs + 1);
    const [lx, ly] = quadPoint(p0, p1, p2, t);
    const ang = quadAngle(p0, p1, p2, t);
    const len = (1 - t * 0.65) * (height * 0.28);
    drawTinyLeaf(ctx, lx, ly, ang - 0.95, len, len * 0.32, 210);
    drawTinyLeaf(ctx, lx, ly, ang + 0.95, len, len * 0.32, 195);
  }
}

// 2. Conical lupine / foxglove spike
function drawFlowerSpike(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  height: number,
  lean: number,
  sway: number
) {
  const p0: [number, number] = [x, baseY];
  const p1: [number, number] = [x + lean * 0.35 + sway * 0.4, baseY - height * 0.5];
  const p2: [number, number] = [x + lean + sway, baseY - height];

  ctx.beginPath();
  ctx.moveTo(p0[0], p0[1]);
  ctx.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]);
  ctx.strokeStyle = 'rgb(165,165,165)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Stem leaves near lower half
  const [sx, sy] = quadPoint(p0, p1, p2, 0.35);
  drawTinyLeaf(ctx, sx, sy, -0.7, height * 0.22, 2.2, 180);
  drawTinyLeaf(ctx, sx, sy, -2.4, height * 0.22, 2.2, 180);

  // Conical cluster of florets on upper 42%
  for (let i = 0; i < 11; i++) {
    const t = 0.56 + (i / 11) * 0.44;
    const [fx, fy] = quadPoint(p0, p1, p2, t);
    const spread = (1 - (t - 0.56) / 0.44) * 3.6 + 0.8;
    const side = i % 2 === 0 ? 1 : -1;
    ctx.beginPath();
    ctx.arc(fx + side * spread * 0.65, fy, spread * 0.55, 0, Math.PI * 2);
    ctx.fillStyle = 'rgb(235,235,235)';
    ctx.fill();
  }
}

// 3. Arching fountain grass & reed tuft
function drawFountainClump(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  maxH: number,
  sway: number,
  seed: number
) {
  const blades = 16;
  for (let i = 0; i < blades; i++) {
    const frac = i / (blades - 1) - 0.5; // -0.5 .. 0.5
    const h = maxH * (1 - Math.abs(frac) * 0.65) * (0.82 + ((i * 7 + seed) % 5) * 0.06);
    const spread = frac * maxH * 1.05 + sway * (0.7 + Math.abs(frac));
    const p0: [number, number] = [cx + frac * 4, baseY];
    const p1: [number, number] = [cx + spread * 0.35, baseY - h * 0.72];
    const p2: [number, number] = [cx + spread, baseY - h * (1 - Math.abs(frac) * 0.28)];

    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    ctx.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]);
    const lum = 155 + (i % 4) * 24;
    ctx.strokeStyle = `rgb(${lum},${lum},${lum})`;
    ctx.lineWidth = i % 5 === 0 ? 1.4 : 1.0;
    ctx.stroke();

    // Seed head on selected tall central reeds
    if (i === 6 || i === 9) {
      const ang = quadAngle(p0, p1, p2, 0.98);
      drawTinyLeaf(ctx, p2[0], p2[1], ang, 5.5, 1.6, 245);
    }
  }
}

// 4. Umbel / Queen Anne's lace cluster
function drawUmbelCluster(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  height: number,
  lean: number,
  sway: number
) {
  const tx = x + lean + sway;
  const ty = baseY - height;

  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.quadraticCurveTo(x + lean * 0.4 + sway * 0.4, baseY - height * 0.55, tx, ty);
  ctx.strokeStyle = 'rgb(170,170,170)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Radiating umbel spokes + tiny flower umbrella
  const spokes = 7;
  for (let i = 0; i < spokes; i++) {
    const a = -Math.PI * 0.85 + (i / (spokes - 1)) * Math.PI * 0.7;
    const rx = tx + Math.cos(a) * 6.5;
    const ry = ty + Math.sin(a) * 4.5;
    ctx.beginPath();
    ctx.moveTo(tx, ty + 2);
    ctx.lineTo(rx, ry);
    ctx.strokeStyle = 'rgb(150,150,150)';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(rx, ry, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgb(245,245,245)';
    ctx.fill();
  }
}

// 5. Drooping bellflower / wildflower stem
function drawBellflowerStem(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  height: number,
  dir: 1 | -1,
  sway: number
) {
  const p0: [number, number] = [x, baseY];
  const p1: [number, number] = [x + dir * 4 + sway * 0.5, baseY - height * 0.75];
  const p2: [number, number] = [x + dir * 12 + sway, baseY - height * 0.92];

  ctx.beginPath();
  ctx.moveTo(p0[0], p0[1]);
  ctx.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]);
  ctx.strokeStyle = 'rgb(175,175,175)';
  ctx.lineWidth = 1.05;
  ctx.stroke();

  // Hanging bell blossoms along upper arch
  [0.62, 0.8, 0.98].forEach((t) => {
    const [bx, by] = quadPoint(p0, p1, p2, t);
    drawTinyLeaf(ctx, bx, by + 0.5, Math.PI * 0.48, 4.8, 2.2, 240);
  });
}

// 6. Wild daisy / cosmos cluster
function drawWildFlowerClump(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  height: number,
  sway: number
) {
  const offsets = [
    { dx: -5, h: height * 0.78, lean: -5 },
    { dx: 0, h: height, lean: 1 },
    { dx: 5, h: height * 0.84, lean: 6 },
  ];

  offsets.forEach((st) => {
    const tx = cx + st.dx + st.lean + sway;
    const ty = baseY - st.h;
    ctx.beginPath();
    ctx.moveTo(cx + st.dx, baseY);
    ctx.quadraticCurveTo(cx + st.dx + sway * 0.4, baseY - st.h * 0.5, tx, ty);
    ctx.strokeStyle = 'rgb(170,170,170)';
    ctx.lineWidth = 1.05;
    ctx.stroke();

    // 5 tiny petals
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      drawTinyLeaf(ctx, tx, ty, a, 3.8, 1.5, 242);
    }
  });
}

export default function FooterFlora() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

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

    // 3 randomly wandering yellow fireflies across the footer meadow
    interface FooterFirefly {
      nx: number;
      ny: number;
      vx: number;
      vy: number;
      tx: number;
      ty: number;
      phase: number;
      pulseSpeed: number;
    }

    const rand = (min: number, max: number) => min + Math.random() * (max - min);
    const pickTarget = (): [number, number] => [rand(0.05, 0.95), rand(0.14, 0.84)];

    const fireflies: FooterFirefly[] = [0, 1, 2].map((idx) => {
      const [tx, ty] = pickTarget();
      return {
        nx: rand(0.1 + idx * 0.28, 0.32 + idx * 0.28),
        ny: rand(0.2, 0.75),
        vx: 0,
        vy: 0,
        tx,
        ty,
        phase: idx * 2.2 + Math.random() * 2,
        pulseSpeed: 1.45 + idx * 0.3,
      };
    });

    let targetBright = Boolean((window as Window & { __horizonVisible?: boolean }).__horizonVisible);
    let sceneBoost = targetBright ? 1 : 0;
    let lastTick = performance.now();

    const onHorizonState = (e: Event) => {
      const custom = e as CustomEvent<{ visible?: boolean; immediate?: boolean }>;
      targetBright = Boolean(custom.detail?.visible);
      if (custom.detail?.immediate || reducedMotion) {
        sceneBoost = targetBright ? 1 : 0;
      }
    };
    window.addEventListener('horizon-state', onHorizonState);

    let rafId = 0;
    let lastFrameTime = 0;

    const render = (now: number) => {
      rafId = window.requestAnimationFrame(render);
      if (now - lastFrameTime < 55) return;
      lastFrameTime = now;

      const dt = Math.min(0.1, Math.max(0, (now - lastTick) / 1000));
      lastTick = now;
      if (targetBright && sceneBoost < 1) {
        const rate = reducedMotion ? 100 : 1 / 1.2;
        sceneBoost = Math.min(1, sceneBoost + dt * rate);
      } else if (!targetBright && sceneBoost > 0) {
        const rate = reducedMotion ? 100 : 1 / 1.05;
        sceneBoost = Math.max(0, sceneBoost - dt * rate);
      }
      const boost = easeInOutCubic(sceneBoost);

      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.floor(rect.width * dpr);
      const targetH = Math.floor(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const cellW = 5.5;
      const cellH = 9;
      const cols = Math.max(60, Math.floor(rect.width / cellW));
      const rows = Math.max(14, Math.floor(rect.height / cellH));

      if (offscreen.width !== cols || offscreen.height !== rows) {
        offscreen.width = cols;
        offscreen.height = rows;
      }

      offCtx.setTransform(1, 0, 0, 1, 0, 0);
      offCtx.fillStyle = '#000000';
      offCtx.fillRect(0, 0, cols, rows);

      const tSec = reducedMotion ? 0 : now * 0.001;

      // Rolling organic soil/mound contour (rises and dips naturally across the width)
      const moundYAt = (x: number) => {
        const u = x / cols;
        const hill =
          Math.sin(u * Math.PI * 3.2 + 0.4) * rows * 0.08 +
          Math.cos(u * Math.PI * 7.5) * rows * 0.04;
        return rows - rows * 0.14 + hill;
      };

      offCtx.beginPath();
      offCtx.moveTo(0, rows);
      for (let x = 0; x <= cols; x += 2) {
        offCtx.lineTo(x, moundYAt(x));
      }
      offCtx.lineTo(cols, rows);
      offCtx.closePath();
      offCtx.fillStyle = 'rgb(195,195,195)';
      offCtx.fill();

      // Base irregular short wild grass along the rolling contour (with natural gaps/valleys)
      const shortCount = Math.floor(cols * 1.35);
      for (let i = 0; i < shortCount; i++) {
        const h1 = Math.sin(i * 12.9898 + 1.7) * 43758.5453;
        const r1 = h1 - Math.floor(h1);
        const x = (i / shortCount) * cols;
        const by = moundYAt(x) + 1.5;

        // Vary grass height smoothly in clumps rather than uniform carpet
        const clumpFactor = 0.45 + 0.55 * Math.max(0, Math.sin((x / cols) * Math.PI * 6.5 + 0.8));
        const gh = rows * (0.12 + r1 * 0.24) * clumpFactor;
        const sway = reducedMotion ? 0 : Math.sin(tSec * 1.2 + x * 0.08) * 1.2;
        const lean = (r1 - 0.5) * 5 + sway;

        offCtx.beginPath();
        offCtx.moveTo(x, by);
        offCtx.quadraticCurveTo(x + lean * 0.4, by - gh * 0.6, x + lean, by - gh);
        const lum = Math.round(135 + r1 * 80);
        offCtx.strokeStyle = `rgb(${lum},${lum},${lum})`;
        offCtx.lineWidth = 0.95;
        offCtx.stroke();
      }

      // Diverse botanical specimen clusters spaced organically from left edge to right edge
      const clusterSpacing = 22;
      const clusterCount = Math.max(6, Math.floor(cols / clusterSpacing));

      for (let idx = 0; idx <= clusterCount; idx++) {
        const jitter = Math.sin(idx * 41.3) * 5;
        const cx = (idx / clusterCount) * cols + jitter;
        const by = moundYAt(cx) + 2;
        const sway = reducedMotion ? 0 : Math.sin(tSec * 1.05 + idx * 0.9) * 2.4;
        const kind = idx % 6;

        if (kind === 0) {
          // Tall dramatic fountain grass + reed spikes
          drawFountainClump(offCtx, cx, by, rows * 0.82, sway, idx);
        } else if (kind === 1) {
          // Layered fern bush (3 fronds fanning out)
          drawFernFrond(offCtx, cx - 3, by, rows * 0.58, -7, sway * 0.8);
          drawFernFrond(offCtx, cx, by, rows * 0.72, 2, sway);
          drawFernFrond(offCtx, cx + 3, by, rows * 0.52, 8, sway * 0.85);
        } else if (kind === 2) {
          // Lupine / foxglove flower spikes + base grass tuft
          drawFountainClump(offCtx, cx, by, rows * 0.36, sway * 0.5, idx);
          drawFlowerSpike(offCtx, cx - 3, by, rows * 0.76, -4, sway);
          drawFlowerSpike(offCtx, cx + 3, by, rows * 0.62, 5, sway * 0.9);
        } else if (kind === 3) {
          // Queen Anne's lace umbels + short fern
          drawUmbelCluster(offCtx, cx - 4, by, rows * 0.68, -4, sway);
          drawUmbelCluster(offCtx, cx + 3, by, rows * 0.54, 5, sway * 0.85);
          drawFernFrond(offCtx, cx, by, rows * 0.42, -2, sway * 0.6);
        } else if (kind === 4) {
          // Drooping bellflowers + medium fountain clump
          drawFountainClump(offCtx, cx, by, rows * 0.48, sway * 0.7, idx);
          drawBellflowerStem(offCtx, cx - 2, by, rows * 0.74, -1, sway);
          drawBellflowerStem(offCtx, cx + 2, by, rows * 0.64, 1, sway * 0.9);
        } else {
          // Wild cosmos / daisy cluster
          drawFountainClump(offCtx, cx, by, rows * 0.34, sway * 0.5, idx);
          drawWildFlowerClump(offCtx, cx, by, rows * 0.68, sway);
        }
      }

      const imgData = offCtx.getImageData(0, 0, cols, rows).data;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rect.width, rect.height);
      ctx.font = '8.5px "IBM Plex Mono", ui-monospace, monospace';
      ctx.textBaseline = 'top';

      const fb = SCENE_BRIGHTNESS.footerFlora;
      const minAlpha = fb.contentMinAlpha + (fb.nightMinAlpha - fb.contentMinAlpha) * boost;
      const maxAlpha = fb.contentMaxAlpha + (fb.nightMaxAlpha - fb.contentMaxAlpha) * boost;
      const cr = Math.round(fb.contentColor[0] + (fb.nightColor[0] - fb.contentColor[0]) * boost);
      const cg = Math.round(fb.contentColor[1] + (fb.nightColor[1] - fb.contentColor[1]) * boost);
      const cb = Math.round(fb.contentColor[2] + (fb.nightColor[2] - fb.contentColor[2]) * boost);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = (r * cols + c) * 4;
          const lum = imgData[idx];
          if (lum < 18) continue;

          const norm = lum / 255;
          const charIdx = Math.min(RAMP.length - 1, Math.floor(norm * (RAMP.length - 1)));
          const ch = RAMP[charIdx];
          if (ch === ' ') continue;

          const alpha = Math.min(1, minAlpha + norm * (maxAlpha - minAlpha));
          ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${alpha.toFixed(2)})`;
          ctx.fillText(ch, c * cellW, r * cellH);
        }
      }

      // Draw 3 randomly wandering yellow fireflies (occluded when behind footer flora)
      fireflies.forEach((ff) => {
        if (!reducedMotion) {
          const dx = ff.tx - ff.nx;
          const dy = ff.ty - ff.ny;
          const dist = Math.hypot(dx, dy);
          if (dist < 0.04) {
            const [ntx, nty] = pickTarget();
            ff.tx = ntx;
            ff.ty = nty;
          } else {
            ff.vx += (dx / dist) * 0.00028 + (Math.random() - 0.5) * 0.00018;
            ff.vy += (dy / dist) * 0.00055 + (Math.random() - 0.5) * 0.00035;
          }

          ff.vx *= 0.95;
          ff.vy *= 0.95;
          const maxV = 0.0032;
          const sp = Math.hypot(ff.vx, ff.vy);
          if (sp > maxV) {
            ff.vx = (ff.vx / sp) * maxV;
            ff.vy = (ff.vy / sp) * maxV;
          }

          ff.nx = Math.max(0.03, Math.min(0.97, ff.nx + ff.vx));
          ff.ny = Math.max(0.12, Math.min(0.88, ff.ny + ff.vy));
        }

        const fx = ff.nx * rect.width;
        const fy = ff.ny * rect.height;

        // Depth oscillation: z < 0 means behind footer grass/flowers
        const z = reducedMotion ? 1 : Math.sin(tSec * 0.5 + ff.phase * 1.6);
        if (z < 0) {
          const fc = Math.max(0, Math.min(cols - 1, Math.floor(fx / cellW)));
          const fr = Math.max(0, Math.min(rows - 1, Math.floor(fy / cellH)));
          let occluded = false;
          for (let dr = -1; dr <= 1 && !occluded; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nr = Math.max(0, Math.min(rows - 1, fr + dr));
              const nc = Math.max(0, Math.min(cols - 1, fc + dc));
              if (imgData[(nr * cols + nc) * 4] >= 18) {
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

        const glow = ctx.createRadialGradient(fx, fy, 0, fx, fy, 16);
        glow.addColorStop(0, `rgba(253, 224, 71, ${(0.55 * pulse).toFixed(2)})`);
        glow.addColorStop(0.45, `rgba(250, 204, 21, ${(0.22 * pulse).toFixed(2)})`);
        glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(fx, fy, 16, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(254, 240, 138, ${(0.6 + 0.4 * pulse).toFixed(2)})`;
        ctx.font = '10.5px "IBM Plex Mono", ui-monospace, monospace';
        ctx.fillText('*', fx - 3, fy - 5);
      });
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('horizon-state', onHorizonState);
      mq.removeEventListener('change', onMotionChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none block h-36 w-full sm:h-44"
    />
  );
}
