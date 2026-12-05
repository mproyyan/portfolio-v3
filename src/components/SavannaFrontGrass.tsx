import { useEffect, useRef } from 'react';

const RAMP = ' .,:;i1tfjrxnuvcz*#MW&8%B@$';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Component 2: Foreground 3D Vanishing-Point Savanna Grass
 * Positioned at z-[4] — BETWEEN the tree (z-[2]) and the footer flora (z-20),
 * filling the left, right, and foreground savanna ground plane with 3D perspective short grass.
 */
export default function SavannaFrontGrass() {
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

    let targetVisible = Boolean(window.__savannaVisible);
    let growth = 0;
    let lastTick = performance.now();

    const onSavannaState = (e: Event) => {
      const custom = e as CustomEvent<{ visible: boolean }>;
      targetVisible = Boolean(custom.detail?.visible);
      startLoop();
    };
    window.addEventListener('savanna-state', onSavannaState);

    let rafId = 0;
    let running = false;
    let lastFrameTime = 0;

    const render = (now: number) => {
      const dt = Math.min(0.1, (now - lastTick) / 1000);
      lastTick = now;

      const speed = reducedMotion ? 4.0 : targetVisible ? 0.9 : 1.15;
      if (targetVisible && growth < 1) {
        growth = Math.min(1, growth + dt * speed);
      } else if (!targetVisible && growth > 0) {
        growth = Math.max(0, growth - dt * speed);
      }

      if (growth <= 0.001 && !targetVisible) {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        running = false;
        return;
      }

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

      const cellW = 6;
      const cellH = 10;
      const cols = Math.max(60, Math.floor(w / cellW));
      const rows = Math.max(30, Math.floor(h / cellH));

      if (offscreen.width !== cols || offscreen.height !== rows) {
        offscreen.width = cols;
        offscreen.height = rows;
      }

      offCtx.setTransform(1, 0, 0, 1, 0, 0);
      offCtx.fillStyle = '#000000';
      offCtx.fillRect(0, 0, cols, rows);

      const tSec = reducedMotion ? 0 : now * 0.001;

      // Shared 3D vanishing point with SavannaBackGrass so perspective rays align seamlessly!
      const vpX = cols * 0.5;
      const horizonY = rows * 0.53;
      const frontStartY = rows * 0.76;
      const frontEndY = rows * 0.95;

      const depthRows = 11;
      const tuftsPerSide = 22;

      for (let rIdx = 0; rIdx < depthRows; rIdx++) {
        const localT = (rIdx + 0.5) / depthRows; // 0..1 within front band
        const baseY = frontStartY + Math.pow(localT, 1.45) * (frontEndY - frontStartY);
        // Overall perspective scale relative to horizonY
        const zGlobal = (baseY - horizonY) / (frontEndY - horizonY);
        const perspectiveScale = 0.45 + zGlobal * 1.15;

        // Foreground grows slightly after mid-ground (natural wave from horizon -> viewer,
        // and reverses cleanly from viewer -> horizon when disappearing!)
        const rowDelay = 0.16 + localT * 0.28;

        for (let side of [-1, 1] as const) {
          for (let k = 0; k < tuftsPerSide; k++) {
            const h1 = Math.sin((rIdx * 61 + k * 37 + (side > 0 ? 19 : 5)) * 12.9898) * 43758.5453;
            const rand1 = h1 - Math.floor(h1);
            const h2 = Math.sin((rIdx * 43 + k * 83 + (side > 0 ? 13 : 23)) * 78.233) * 24634.6345;
            const rand2 = h2 - Math.floor(h2);

            // Emphasize left & right foreground flanks between tree roots and footer,
            // while still bridging gently across the savanna plain
            const u = side * (0.02 + (k / tuftsPerSide) * 0.98 + (rand1 - 0.5) * 0.035);
            const cx = vpX + u * (cols * 0.52) * perspectiveScale;
            const cy = baseY + (rand2 - 0.5) * 2.5;

            if (cx < -6 || cx > cols + 6) continue;

            const tuftDelay = rowDelay + rand1 * 0.16;
            const bladeGrowth = easeOutCubic(clamp((growth - tuftDelay) / 0.52, 0, 1));
            if (bladeGrowth <= 0.01) continue;

            // Short crisp savanna grass clump (perspectively taller than back grass, shorter than footer reeds)
            const clumpH = (3.5 + localT * 6.8) * (0.78 + rand2 * 0.48) * bladeGrowth;
            const wind = reducedMotion
              ? 0
              : Math.sin(tSec * 1.25 + cx * 0.07 + rIdx * 0.5) * (0.8 + localT * 1.6) * bladeGrowth;

            const sideBoost = 0.85 + Math.min(0.3, Math.abs(u) * 0.35);
            const baseLum = Math.min(250, Math.round((130 + localT * 90) * sideBoost));

            const bladeCount = 5;
            for (let b = 0; b < bladeCount; b++) {
              const frac = b / (bladeCount - 1) - 0.5; // -0.5 .. 0.5
              const spread = frac * clumpH * 0.95 + wind;
              const bh = clumpH * (1 - Math.abs(frac) * 0.32);

              offCtx.beginPath();
              offCtx.moveTo(cx + frac * 1.6, cy);
              offCtx.quadraticCurveTo(
                cx + spread * 0.35,
                cy - bh * 0.58,
                cx + spread,
                cy - bh
              );
              const lum = Math.max(90, baseLum - Math.abs(b - 2) * 16);
              offCtx.strokeStyle = `rgb(${lum},${lum},${lum})`;
              offCtx.lineWidth = 0.95 + localT * 0.45;
              offCtx.stroke();
            }
          }
        }
      }

      const imgData = offCtx.getImageData(0, 0, cols, rows).data;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.font = '9px "IBM Plex Mono", ui-monospace, monospace';
      ctx.textBaseline = 'top';

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = (r * cols + c) * 4;
          const lum = imgData[idx];
          if (lum < 18) continue;

          const norm = lum / 255;
          const charIdx = Math.min(RAMP.length - 1, Math.floor(norm * (RAMP.length - 1)));
          const ch = RAMP[charIdx];
          if (ch === ' ') continue;

          const alpha = 0.2 + norm * 0.56;
          ctx.fillStyle = `rgba(228, 228, 231, ${alpha.toFixed(2)})`;
          ctx.fillText(ch, c * cellW, r * cellH);
        }
      }
    };

    const startLoop = () => {
      if (!running) {
        running = true;
        lastTick = performance.now();
        rafId = window.requestAnimationFrame(render);
      }
    };

    if (targetVisible) {
      startLoop();
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('savanna-state', onSavannaState);
      mq.removeEventListener('change', onMotionChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[4] h-screen w-screen"
    />
  );
}
