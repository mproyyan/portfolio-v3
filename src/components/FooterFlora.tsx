import { useEffect, useRef } from 'react';

const RAMP = ' .,:;i1tfjrxnuvcz*#MW&8%B@$';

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

    let rafId = 0;
    let lastFrameTime = 0;

    const render = (now: number) => {
      rafId = window.requestAnimationFrame(render);
      if (now - lastFrameTime < 55) return;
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
      const cellH = 9.5;
      const cols = Math.max(48, Math.floor(rect.width / cellW));
      const rows = Math.max(10, Math.floor(rect.height / cellH));

      if (offscreen.width !== cols || offscreen.height !== rows) {
        offscreen.width = cols;
        offscreen.height = rows;
      }

      offCtx.setTransform(1, 0, 0, 1, 0, 0);
      offCtx.fillStyle = '#000000';
      offCtx.fillRect(0, 0, cols, rows);

      const tSec = reducedMotion ? 0 : now * 0.001;

      // Dense soil/turf base along the bottom
      const baseGrad = offCtx.createLinearGradient(0, rows * 0.55, 0, rows);
      baseGrad.addColorStop(0, 'rgba(20,20,20,0)');
      baseGrad.addColorStop(0.6, 'rgba(130,130,130,0.8)');
      baseGrad.addColorStop(1, 'rgb(220,220,220)');
      offCtx.fillStyle = baseGrad;
      offCtx.fillRect(0, rows * 0.55, cols, rows * 0.45);

      // Edge-to-edge grass blades, tall reeds, and wildflower tufts
      const bladeCount = Math.floor(cols * 2.2);
      for (let i = 0; i < bladeCount; i++) {
        // Deterministic pseudo-random per blade
        const h1 = Math.sin(i * 12.9898 + 3.14) * 43758.5453;
        const h2 = Math.sin(i * 78.233 + 1.41) * 24634.6345;
        const r1 = h1 - Math.floor(h1);
        const r2 = h2 - Math.floor(h2);

        const x0 = (i / bladeCount) * cols + (r1 - 0.5) * 1.5;
        const isTallReed = i % 19 === 0;
        const isFlowerStem = i % 27 === 5;

        const bladeH = isTallReed
          ? rows * (0.68 + r2 * 0.28)
          : isFlowerStem
            ? rows * (0.52 + r2 * 0.25)
            : rows * (0.25 + r2 * 0.42);

        const wave = reducedMotion ? 0 : Math.sin(tSec * 1.15 + x0 * 0.09 + r1 * 2) * 1.8;
        const lean = (r1 - 0.5) * 5.5 + wave;

        offCtx.beginPath();
        offCtx.moveTo(x0, rows);
        offCtx.quadraticCurveTo(x0 + lean * 0.35, rows - bladeH * 0.55, x0 + lean, rows - bladeH);
        const lum = Math.round(145 + r2 * 95);
        offCtx.strokeStyle = `rgb(${lum},${lum},${lum})`;
        offCtx.lineWidth = isTallReed ? 1.4 : 1.1;
        offCtx.stroke();

        // Tall reed seed spike at tip
        if (isTallReed) {
          const tx = x0 + lean;
          const ty = rows - bladeH;
          offCtx.beginPath();
          offCtx.ellipse(tx, ty + 1.5, 1.3, 3.2, lean * 0.08, 0, Math.PI * 2);
          offCtx.fillStyle = 'rgb(240,240,240)';
          offCtx.fill();
        }

        // Tiny wildflower cluster at tip
        if (isFlowerStem) {
          const fx = x0 + lean;
          const fy = rows - bladeH;
          offCtx.beginPath();
          offCtx.arc(fx, fy, 2.2, 0, Math.PI * 2);
          offCtx.fillStyle = 'rgb(245,245,245)';
          offCtx.fill();
        }
      }

      const imgData = offCtx.getImageData(0, 0, cols, rows).data;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rect.width, rect.height);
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

          const alpha = 0.2 + norm * 0.55;
          ctx.fillStyle = `rgba(228, 228, 231, ${alpha.toFixed(2)})`;
          ctx.fillText(ch, c * cellW, r * cellH);
        }
      }
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      mq.removeEventListener('change', onMotionChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none block h-24 w-full sm:h-28"
    />
  );
}
