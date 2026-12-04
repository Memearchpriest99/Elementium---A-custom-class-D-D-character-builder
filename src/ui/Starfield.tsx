import { useEffect, useRef } from 'react';
import { camera, projectSky } from './camera';
import { buildNeighbours, constellationEdges, stepFade, stringAlpha } from './constellation';

interface Star {
  x: number;
  y: number;
  z: number;
  r: number;
  a: number;
  ph: number;
  sp: number;
  bright: boolean;
}
interface Nebula {
  x: number;
  y: number;
  r: number;
  z: number;
  a: number;
  ph: number;
  sp: number;
  img: HTMLCanvasElement;
}

const sprite = (color: string, size: number) => {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!,
    gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, color);
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, size, size);
  return c;
};
const NEB_COLORS = [
  'rgba(40,90,130,.55)',
  'rgba(55,50,120,.5)',
  'rgba(60,85,110,.45)',
  'rgba(80,50,105,.4)',
  'rgba(30,70,95,.5)',
];

/**
 * Decorative canvas sky behind the tree (screen theme only, never exported). Every star and nebula sits at a depth `z` (0.1-0.55 for
 * stars, 0.08-0.18 for the milky way): the camera moves a layer `z` times as far as the tree and zooms it `zoom^z` times as much, so
 * panning and zooming the tree slides the sky behind it with depth. A little mouse parallax and a slow sidereal drift sit on top.
 */
export function Starfield({ dimStrings = false }: { dimStrings?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const dimRef = useRef(dimStrings);
  dimRef.current = dimStrings;
  useEffect(() => {
    const cv = ref.current!,
      ctx = cv.getContext('2d')!;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0,
      H = 0,
      dpr = 1,
      raf = 0,
      mx = 0,
      my = 0,
      mouseSeen = false;
    const starSprite = sprite('rgba(220,235,255,1)', 32);
    const nebulae: Nebula[] = Array.from({ length: 11 }, (_, i) => {
      const t = i / 10,
        onBand = i < 8; // a soft diagonal band plus a few strays
      return {
        x: onBand ? -700 + 1400 * t + (Math.random() - 0.5) * 200 : (Math.random() - 0.5) * 1400,
        y: onBand ? 500 - 1000 * t + (Math.random() - 0.5) * 260 : (Math.random() - 0.5) * 1000,
        r: 260 + Math.random() * 340,
        z: 0.08 + Math.random() * 0.1,
        a: 0.35 + Math.random() * 0.35,
        ph: Math.random() * 6.28,
        sp: 0.02 + Math.random() * 0.04,
        img: sprite(NEB_COLORS[i % NEB_COLORS.length]!, 256),
      };
    });
    const stars: Star[] = Array.from({ length: 900 }, () => {
      const bright = Math.random() < 0.06;
      return {
        x: (Math.random() - 0.5) * 2000,
        y: (Math.random() - 0.5) * 1400,
        z: 0.1 + Math.random() * 0.45,
        r: bright ? 1.4 + Math.random() * 1.4 : 0.4 + Math.random() * 0.9,
        a: bright ? 0.9 : 0.25 + Math.random() * 0.55,
        ph: Math.random() * 6.28,
        sp: 0.4 + Math.random() * 1.8,
        bright,
      };
    });
    // constellation strings: a fixed graph over the bright stars; edges near the mouse fade in and out slowly (none under reduced motion)
    const brights = stars.filter((s) => s.bright);
    const nb = buildNeighbours(brights, 3);
    const fades = new Map<string, number>();
    let lastNow = 0;
    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = innerWidth;
      H = innerHeight;
      cv.width = W * dpr;
      cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      last = '';
    };
    // under reduced motion nothing twinkles or drifts, so the sky is redrawn only when the camera, the mouse or the window changed
    let last = '';
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      const key = `${camera.cx.toFixed(2)}|${camera.cy.toFixed(2)}|${camera.s.toFixed(4)}|${mx.toFixed(3)}|${my.toFixed(3)}`;
      if (reduce && key === last) return;
      last = key;
      const t = reduce ? 0 : now / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const proj = (x: number, y: number, z: number) => projectSky(camera, x, y, z, W, H, mx, my);
      ctx.globalCompositeOperation = 'lighter';
      for (const b of nebulae) {
        const [x, y, sc] = proj(
          b.x + Math.sin(t * b.sp + b.ph) * 30,
          b.y + Math.cos(t * b.sp * 0.8 + b.ph) * 20,
          b.z,
        );
        const r = b.r * sc;
        ctx.globalAlpha = b.a * (0.85 + 0.15 * Math.sin(t * b.sp * 2 + b.ph));
        ctx.drawImage(b.img, x - r, y - r, 2 * r, 2 * r);
      }
      const drift = t * 2; // slow sidereal drift
      for (const s of stars) {
        const [x, y] = proj(s.x + drift * s.z, s.y, s.z);
        if (x < -10 || y < -10 || x > W + 10 || y > H + 10) continue;
        ctx.globalAlpha = s.a * (reduce ? 0.8 : 0.55 + 0.45 * Math.sin(t * s.sp + s.ph));
        if (s.bright) {
          const r = s.r * 5;
          ctx.drawImage(starSprite, x - r, y - r, 2 * r, 2 * r);
        }
        ctx.fillStyle = '#e4eeff';
        ctx.fillRect(x - s.r / 2, y - s.r / 2, s.r, s.r);
      }
      if (!reduce) {
        const dt = Math.min(0.1, lastNow ? (now - lastNow) / 1000 : 0);
        lastNow = now;
        const sp = brights.map((s) => {
          const [x, y] = proj(s.x + drift * s.z, s.y, s.z);
          return { x, y };
        });
        const on = new Set<string>();
        if (mouseSeen)
          for (const [i, j] of constellationEdges(
            sp,
            nb,
            { x: (mx + 0.5) * W, y: (my + 0.5) * H },
            3,
            260,
          ))
            on.add(`${i}-${j}`);
        for (const k of on) if (!fades.has(k)) fades.set(k, 0);
        ctx.strokeStyle = '#bcd6ff';
        ctx.lineWidth = 0.8;
        for (const [k, v] of fades) {
          const nv = stepFade(v, on.has(k), dt);
          if (nv <= 0) {
            fades.delete(k);
            continue;
          }
          fades.set(k, nv);
          const [i, j] = k.split('-').map(Number) as [number, number];
          ctx.globalAlpha = stringAlpha(nv, dimRef.current);
          ctx.beginPath();
          ctx.moveTo(sp[i]!.x, sp[i]!.y);
          ctx.lineTo(sp[j]!.x, sp[j]!.y);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    };
    const onMove = (e: MouseEvent) => {
      mouseSeen = true;
      mx = e.clientX / W - 0.5;
      my = e.clientY / H - 0.5;
    };
    resize();
    raf = requestAnimationFrame(draw);
    addEventListener('resize', resize);
    addEventListener('mousemove', onMove);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('resize', resize);
      removeEventListener('mousemove', onMove);
    };
  }, []);
  return <canvas ref={ref} className="sky" />;
}
