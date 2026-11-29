import { useEffect, useRef } from "react";

const COLORS = ["#d6452c", "#2f6fdc", "#2e9e5b", "#e8711a", "#d6397a", "#0f8f9e", "#f2c14e"];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  c: string;
  a: number;
  va: number;
  life: number;
}

export function Confetti({ count = 150 }: { count?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
    };
    resize();
    window.addEventListener("resize", resize);

    const W = () => window.innerWidth;
    const H = () => window.innerHeight;
    const parts: Particle[] = Array.from({ length: count }, () => {
      const side = Math.random() < 0.5 ? -1 : 1;
      return {
        x: W() / 2 + side * W() * 0.28 * Math.random(),
        y: H() * 0.4,
        vx: (Math.random() - 0.5) * 9 + side * 1.5,
        vy: -(7 + Math.random() * 9),
        r: 4 + Math.random() * 5,
        c: COLORS[Math.floor(Math.random() * COLORS.length)],
        a: Math.random() * Math.PI,
        va: (Math.random() - 0.5) * 0.25,
        life: 1,
      };
    });

    let raf = 0;
    let last = performance.now();
    const t0 = last;
    const tick = (now: number) => {
      const dt = Math.min(0.034, (now - last) / 1000);
      last = now;
      const k = dt * 60;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W(), H());
      const age = (now - t0) / 1000;
      for (const p of parts) {
        p.vy += 0.35 * k;
        p.vx *= 0.995;
        p.x += p.vx * k;
        p.y += p.vy * k;
        p.a += p.va * k;
        if (age > 2.2) p.life = Math.max(0, p.life - dt * 1.4);
        ctx.save();
        ctx.globalAlpha = p.life;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.a);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.r, -p.r * 0.55, p.r * 2, p.r * 1.1);
        ctx.restore();
      }
      if (age < 4.2) raf = requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, W(), H());
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [count]);

  return <canvas ref={ref} className="pointer-events-none fixed inset-0 z-50" aria-hidden />;
}
