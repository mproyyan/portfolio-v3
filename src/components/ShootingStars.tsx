import { useEffect, useRef } from 'react';
import type { SceneState } from './MoonlitHorizon';

interface ShootingStar {
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  maxReach: number; // 0.36..0.98 of trajectory toward horizonY
  duration: number; // ms (420..1750)
  startTime: number;
  specks: Array<{ offset: number; perp: number; ch: string }>;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Blue shooting stars rendered at z-[1]:
 * strictly IN FRONT of #intro-moon (z-0) and BEHIND all trees (MoonlitHorizon z-[2], AmbientAsciiWorld z-[3]).
 * Only triggers when content is hidden in Night Garden mode (`html.garden-night` & progress >= 0.85).
 */
export default function ShootingStars() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = mq.matches;

    let activeStars: ShootingStar[] = [];
    let timerId = 0;
    let rafId = 0;
    let running = false;

    const clearTimer = () => {
      if (timerId) {
        window.clearTimeout(timerId);
        timerId = 0;
      }
    };

    const getSceneState = (): SceneState =>
      window.__sceneState ?? { progress: 0, stage1: 0, stage2: 0, active: false };

    const isNightReady = () => {
      if (reducedMotion || document.visibilityState === 'hidden') return false;
      const inNight = document.documentElement.classList.contains('garden-night');
      const state = getSceneState();
      return inNight && state.progress >= 0.85;
    };

    const spawnBurst = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (w === 0 || h === 0) return;

      // Weighted burst count: 50% single, 30% double, 10% triple, 10% quadruple
      const roll = Math.random();
      const count = roll < 0.5 ? 1 : roll < 0.8 ? 2 : roll < 0.9 ? 3 : 4;

      // Shared direction & entry angle across simultaneous stars; duration & reach vary per star
      const horizonY = h * 0.56;
      const dir = Math.random() < 0.5 ? 1 : -1;
      const angle = ((22 + Math.random() * 26) * Math.PI) / 180;
      const startTime = performance.now();

      // Stratified horizontal bands across [0.10, 0.90] so simultaneous stars stay separated
      const bandWidth = 0.8 / count;
      const targets = Array.from(
        { length: count },
        (_, i) => 0.1 + i * bandWidth + (0.15 + Math.random() * 0.7) * bandWidth
      );
      for (let i = targets.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [targets[i], targets[j]] = [targets[j], targets[i]];
      }

      const speckChars = ['.', ':', '*', '.'];
      activeStars = targets.map((uTarget) => {
        const targetX = w * uTarget;
        const startY = h * (-0.04 + Math.random() * 0.2);
        const dy = horizonY - startY;
        const dx = dir * (dy / Math.tan(angle));
        const startX = targetX - dx;

        // Independent duration & fade-out reach per star
        const duration = 420 + Math.random() * 1330; // ~0.42s fast streak to ~1.75s slow glide
        const maxReach = 0.36 + Math.random() * 0.62;

        const specks = Array.from({ length: 5 }, (_, idx) => ({
          offset: 0.14 + (idx / 5) * 0.72 + Math.random() * 0.08,
          perp: (Math.random() - 0.5) * 3.2,
          ch: speckChars[idx % speckChars.length],
        }));

        return {
          startX,
          startY,
          dx,
          dy,
          maxReach,
          duration,
          startTime,
          specks,
        };
      });

      startLoop();
    };

    const scheduleNext = (initial = false) => {
      clearTimer();
      if (!isNightReady() || activeStars.length > 0) return;
      const delay = initial ? 1800 + Math.random() * 1700 : 5000 + Math.random() * 5000;
      timerId = window.setTimeout(() => {
        timerId = 0;
        if (isNightReady() && activeStars.length === 0) {
          spawnBurst();
        }
      }, delay);
    };

    const stopAndClear = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (w > 0 && h > 0) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
      }
      running = false;
      rafId = 0;
    };

    const render = (now: number) => {
      if (activeStars.length === 0 || reducedMotion) {
        activeStars = [];
        stopAndClear();
        return;
      }

      const w = window.innerWidth;
      const h = window.innerHeight;
      if (w === 0 || h === 0) {
        rafId = window.requestAnimationFrame(render);
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.floor(w * dpr);
      const targetH = Math.floor(h * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const sceneFade = document.documentElement.classList.contains('garden-night')
        ? clamp(getSceneState().stage1, 0, 1)
        : 0;

      if (sceneFade <= 0.01) {
        activeStars = [];
        stopAndClear();
        return;
      }

      const horizonY = h * 0.56;
      let anyAlive = false;

      // Strictly clip sky above the horizon so shooting stars never bleed onto the meadow
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, horizonY);
      ctx.clip();

      for (let sIdx = 0; sIdx < activeStars.length; sIdx++) {
        const star = activeStars[sIdx];
        const p = clamp((now - star.startTime) / star.duration, 0, 1);
        if (p >= 1) continue;

        anyAlive = true;

        const birth = smoothstep(0, 0.12, p);
        const burnout = 1 - smoothstep(0.6, 1.0, p);
        const alpha = birth * burnout * sceneFade;
        if (alpha <= 0.01) continue;

        const headFrac = (1 - Math.pow(1 - p, 1.35)) * star.maxReach;
        const tailSpan = (0.16 + 0.14 * star.maxReach) * (1 - smoothstep(0.62, 1.0, p) * 0.85);
        const tailFrac = Math.max(0, headFrac - tailSpan);

        const hx = star.startX + star.dx * headFrac;
        const hy = star.startY + star.dy * headFrac;
        const tx = star.startX + star.dx * tailFrac;
        const ty = star.startY + star.dy * tailFrac;

        // 1. Soft outer blue glow trail (fades toward tail)
        const outerGrad = ctx.createLinearGradient(hx, hy, tx, ty);
        outerGrad.addColorStop(0, `rgba(125, 211, 252, ${(0.55 * alpha).toFixed(3)})`);
        outerGrad.addColorStop(0.35, `rgba(56, 189, 248, ${(0.28 * alpha).toFixed(3)})`);
        outerGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.strokeStyle = outerGrad;
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(hx, hy);
        ctx.stroke();

        // 2. Crisp inner ice-blue core trail
        const coreGrad = ctx.createLinearGradient(hx, hy, tx, ty);
        coreGrad.addColorStop(0, `rgba(224, 242, 254, ${(0.95 * alpha).toFixed(3)})`);
        coreGrad.addColorStop(0.3, `rgba(96, 165, 250, ${(0.65 * alpha).toFixed(3)})`);
        coreGrad.addColorStop(1, 'rgba(59, 130, 246, 0)');
        ctx.strokeStyle = coreGrad;
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(hx, hy);
        ctx.stroke();

        // 3. Subtle ASCII stardust specks fading along the trail
        const len = Math.hypot(hx - tx, hy - ty) || 1;
        const nx = -(hy - ty) / len;
        const ny = (hx - tx) / len;
        ctx.font = '8.5px "IBM Plex Mono", ui-monospace, monospace';
        ctx.textBaseline = 'middle';
        for (let i = 0; i < star.specks.length; i++) {
          const sp = star.specks[i];
          const sx = hx + (tx - hx) * sp.offset + nx * sp.perp;
          const sy = hy + (ty - hy) * sp.offset + ny * sp.perp;
          const speckAlpha = (1 - sp.offset) * 0.65 * alpha;
          if (speckAlpha <= 0.03) continue;
          ctx.fillStyle = `rgba(186, 230, 253, ${speckAlpha.toFixed(2)})`;
          ctx.fillText(sp.ch, sx - 2.5, sy);
        }

        // 4. Bright blue-white head halo + crisp '*' glint
        const headGlow = ctx.createRadialGradient(hx, hy, 0, hx, hy, 12);
        headGlow.addColorStop(0, `rgba(224, 242, 254, ${(0.88 * alpha).toFixed(3)})`);
        headGlow.addColorStop(0.45, `rgba(56, 189, 248, ${(0.35 * alpha).toFixed(3)})`);
        headGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = headGlow;
        ctx.beginPath();
        ctx.arc(hx, hy, 12, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(240, 249, 255, ${(0.95 * alpha).toFixed(2)})`;
        ctx.font = '10px "IBM Plex Mono", ui-monospace, monospace';
        ctx.fillText('*', hx - 3, hy);
      }

      ctx.restore();

      if (!anyAlive) {
        activeStars = [];
        stopAndClear();
        if (isNightReady()) {
          scheduleNext(false);
        }
        return;
      }

      rafId = window.requestAnimationFrame(render);
    };

    const startLoop = () => {
      if (!running) {
        running = true;
        rafId = window.requestAnimationFrame(render);
      }
    };

    const onSceneWake = () => {
      if (isNightReady()) {
        if (activeStars.length === 0 && !timerId) {
          scheduleNext(true);
        }
      } else {
        clearTimer();
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        clearTimer();
        activeStars = [];
      } else if (isNightReady() && activeStars.length === 0 && !timerId) {
        scheduleNext(true);
      }
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      if (reducedMotion) {
        clearTimer();
        activeStars = [];
      } else if (isNightReady() && activeStars.length === 0 && !timerId) {
        scheduleNext(true);
      }
    };

    window.addEventListener('scene-wake', onSceneWake);
    document.addEventListener('visibilitychange', onVisibilityChange);
    mq.addEventListener('change', onMotionChange);

    if (isNightReady()) {
      scheduleNext(true);
    }

    return () => {
      clearTimer();
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scene-wake', onSceneWake);
      document.removeEventListener('visibilitychange', onVisibilityChange);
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
