import { useEffect, useRef } from 'react';

const RAMP = ' .,:;i1tfjrxnuvcz*#MW&8%B@$';

declare global {
  interface Window {
    __savannaVisible?: boolean;
  }
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Component 1: Distant & Mid-ground 3D Vanishing-Point Savanna Grass
 * Positioned at z-[1] (BEHIND the left windswept tree & right hanging branch at z-[2]).
 * Uses 1-point perspective converging toward a central horizon vanishing point.
 */
export default function SavannaBackGrass() {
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
    // Start at 0 and grow naturally to 1 when visible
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

      // Smooth natural growth (0 -> 1) and exact reverse retraction (1 -> 0)
      const speed = reducedMotion ? 4.0 : targetVisible ? 0.95 : 1.15;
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
      if (now - lastFrameTime < 48 && growth > 0.02 && growth < 0.99) {
        // Keep ~22fps throttle for calm ASCII cadence
      }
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

      const cellW = 6.5;
      const cellH = 10.5;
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

      // 3D Vanishing Point & Horizon setup (in offscreen grid coords)
      const vpX = cols * 0.5;
      const horizonY = rows * 0.53;
      const backPlaneBottomY = rows * 0.81;

      // Subtle horizon mist / distant savanna ridges extending left & right behind trees
      const depthRows = 16;
      const raysPerSide = 26;

      for (let rIdx = 0; rIdx < depthRows; rIdx++) {
        // zDepth: 0 at distant horizon -> 1 at mid-ground boundary
        const zNorm = (rIdx + 0.5) / depthRows;
        // Foreshortened Y coordinate (compressed near horizon, wider toward viewer)
        const baseY = horizonY + Math.pow(zNorm, 2.05) * (backPlaneBottomY - horizonY);

        // Stagger growth from horizon outward so savanna rolls out naturally,
        // and retracts in exact reverse when disappearing
        const rowDelay = zNorm * 0.32;
        const rowGrowth = easeOutCubic(clamp((growth - rowDelay) / 0.68, 0, 1));
        if (rowGrowth <= 0.01) continue;

        // Perspective spread factor from vanishing point
        const perspectiveScale = 0.14 + zNorm * 1.15;

        for (let side of [-1, 1] as const) {
          for (let k = 0; k < raysPerSide; k++) {
            // Lateral world coordinate u distributed across left & right savanna plains
            const h1 = Math.sin((rIdx * 73 + k * 29 + (side > 0 ? 11 : 3)) * 12.9898) * 43758.5453;
            const rand1 = h1 - Math.floor(h1);
            const h2 = Math.sin((rIdx * 19 + k * 97 + (side > 0 ? 7 : 17)) * 78.233) * 24634.6345;
            const rand2 = h2 - Math.floor(h2);

            // Spread from subtle center gap outward to far left & right behind tree/branches
            const u = side * (0.04 + (k / raysPerSide) * 1.35 + (rand1 - 0.5) * 0.04);
            const tuftX = vpX + u * (cols * 0.52) * perspectiveScale;
            const tuftY = baseY + (rand2 - 0.5) * (0.6 + zNorm * 2.2);

            if (tuftX < -4 || tuftX > cols + 4) continue;

            const tuftDelay = rowDelay + rand1 * 0.14;
            const bladeGrowth = easeOutCubic(clamp((growth - tuftDelay) / 0.54, 0, 1));
            if (bladeGrowth <= 0.01) continue;

            // Short savanna grass tuft (3-5 short blades scaled by perspective depth)
            const maxBladeH = (1.1 + zNorm * 4.4) * (0.75 + rand2 * 0.5) * bladeGrowth;
            const wind = reducedMotion
              ? 0
              : Math.sin(tSec * 1.15 + u * 3.5 + zNorm * 4) * (0.3 + zNorm * 1.1) * bladeGrowth;

            // Moonlight shimmer near center-horizon, softer toward far corners
            const moonCatch = Math.exp(-Math.abs(u) * 1.3) * 0.35;
            const lum = Math.min(245, Math.round((85 + zNorm * 105 + moonCatch * 110) * (0.8 + rand1 * 0.25)));

            const bladesInTuft = zNorm < 0.35 ? 2 : 4;
            for (let b = 0; b < bladesInTuft; b++) {
              const fan = (b / Math.max(1, bladesInTuft - 1) - 0.5) * (1.2 + zNorm * 2.8);
              const bx0 = tuftX + fan * 0.35;
              const bxTip = tuftX + fan + wind;
              const byTip = tuftY - maxBladeH * (1 - Math.abs(fan) * 0.1);

              offCtx.beginPath();
              offCtx.moveTo(bx0, tuftY);
              offCtx.quadraticCurveTo(bx0 + ( fan + wind ) * 0.35, tuftY - maxBladeH * 0.55, bxTip, byTip);
              offCtx.strokeStyle = `rgb(${lum},${lum},${lum})`;
              offCtx.lineWidth = 0.75 + zNorm * 0.45;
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
          if (lum < 16) continue;

          const norm = lum / 255;
          const charIdx = Math.min(RAMP.length - 1, Math.floor(norm * (RAMP.length - 1)));
          const ch = RAMP[charIdx];
          if (ch === ' ') continue;

          // Subtle atmospheric perspective: cool pale moonlight tint near horizon, crisp silver lower down
          const yRatio = clamp((r - horizonY) / (backPlaneBottomY - horizonY), 0, 1);
          const alpha = (0.12 + norm * 0.46) * (0.55 + yRatio * 0.45);
          const blueTint = Math.round(238 + (1 - yRatio) * 17);
          ctx.fillStyle = `rgba(220, 228, ${blueTint}, ${alpha.toFixed(2)})`;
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
      className="pointer-events-none fixed inset-0 z-[1] h-screen w-screen"
    />
  );
}
