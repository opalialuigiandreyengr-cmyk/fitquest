"use client";

import { useEffect, useRef } from "react";
import { useEffects } from "@/lib/effects";

type Spark = { x: number; y: number; vx: number; vy: number; size: number; life: number; age: number; color: string; burst: boolean };
const COLORS = ["#4cc3ff", "#b5e6ff", "#8f7bff"];

/**
 * Mana drifting upward, and sparks that fly out each time `burst` changes. Drawn on a canvas so many
 * can move cheaply. Nothing is drawn with game effects off, and it rests while the app is hidden.
 */
export function Embers({ count = 24, burst = 0, from = [0.5, 0.5], color, className = "" }: {
  count?: number; burst?: number; from?: [number, number]; color?: string; className?: string;
}) {
  const effects = useEffects();
  const ref = useRef<HTMLCanvasElement>(null);
  const fire = useRef<() => void>(undefined);
  const settings = useRef({ count, from, color });
  settings.current = { count, from, color };

  useEffect(() => {
    if (!effects) return;
    const canvas = ref.current!;
    const pen = canvas.getContext("2d")!;
    const scale = Math.min(2, devicePixelRatio || 1);
    let sparks: Spark[] = [];
    let frame = 0;
    let last = 0;
    let width = 0;
    let height = 0;

    const size = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * scale;
      canvas.height = height * scale;
      pen.setTransform(scale, 0, 0, scale, 0, 0);
    };
    const drift = (anywhere: boolean): Spark => ({
      x: Math.random() * width, y: anywhere ? Math.random() * height : height + 6,
      vx: (Math.random() - 0.5) * 10, vy: -12 - Math.random() * 26,
      size: 0.8 + Math.random() * 1.8, life: 5 + Math.random() * 6, age: anywhere ? Math.random() * 5 : 0,
      color: COLORS[Math.floor(Math.random() * COLORS.length)], burst: false,
    });

    function tick(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      pen.clearRect(0, 0, width, height);
      pen.globalCompositeOperation = "lighter";
      while (sparks.filter((s) => !s.burst).length < settings.current.count) sparks.push(drift(false));
      for (const s of sparks) {
        s.age += dt;
        if (s.burst) {
          s.vx *= 1 - 2.2 * dt;
          s.vy = s.vy * (1 - 2.2 * dt) + 60 * dt;
        } else s.vx += Math.sin(now / 900 + s.y / 40) * 6 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const left = 1 - s.age / s.life;
        if (left <= 0) continue;
        pen.globalAlpha = Math.min(1, left * (s.burst ? 1.6 : 1.2)) * (s.burst ? 1 : 0.75);
        pen.fillStyle = s.color;
        // Little diamonds, like the rest of the art.
        const r = s.size * (s.burst ? 0.5 + left : 1);
        pen.beginPath();
        pen.moveTo(s.x, s.y - r * 2);
        pen.lineTo(s.x + r, s.y);
        pen.lineTo(s.x, s.y + r * 2);
        pen.lineTo(s.x - r, s.y);
        pen.fill();
      }
      sparks = sparks.filter((s) => s.age < s.life && s.y > -10);
      frame = sparks.length || settings.current.count ? requestAnimationFrame(tick) : 0;
    }
    const wake = () => {
      if (frame || document.hidden) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const rest = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      wake();
    };

    fire.current = () => {
      const { from: [x, y], color: only } = settings.current;
      for (let i = 0; i < 46; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 60 + Math.random() * 260;
        sparks.push({
          x: x * width, y: y * height, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 40,
          size: 1.2 + Math.random() * 2.6, life: 0.5 + Math.random() * 0.8, age: 0,
          color: Math.random() < 0.3 ? "#ffffff" : only ?? COLORS[i % COLORS.length], burst: true,
        });
      }
      wake();
    };
    size();
    sparks = Array.from({ length: settings.current.count }, () => drift(true));
    wake();
    const watch = new ResizeObserver(size);
    watch.observe(canvas);
    document.addEventListener("visibilitychange", rest);
    return () => {
      cancelAnimationFrame(frame);
      pen.clearRect(0, 0, width, height);
      watch.disconnect();
      document.removeEventListener("visibilitychange", rest);
    };
  }, [effects]);

  useEffect(() => {
    if (burst) fire.current?.();
  }, [burst]);

  return <canvas ref={ref} aria-hidden className={`pointer-events-none ${className}`} />;
}
