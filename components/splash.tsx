"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Fills toward the next real step while waiting for it, so it always moves but never claims to be done.
 * It sets the width itself instead of using an animation, so it also works with Reduce Motion on.
 */
function LoadingBar({ step }: { step: number }) {
  const bar = useRef<HTMLDivElement>(null);
  const filled = useRef(0);
  useEffect(() => {
    const fill = bar.current!;
    // Carry on from wherever the bar got to before the app's code had loaded.
    filled.current ||= (fill.offsetWidth / fill.parentElement!.offsetWidth) * 100;
    fill.style.animation = "none";
    const move = (to: number) => {
      filled.current = to;
      fill.style.width = `${to}%`;
    };
    move(Math.max(filled.current, step));
    if (step >= 100) return;
    const timer = setInterval(() => move(filled.current + (Math.min(96, step + 32) - filled.current) * 0.07), 120);
    return () => clearInterval(timer);
  }, [step]);
  return <div aria-hidden className="boot-bar"><div ref={bar} /></div>;
}

/** Opening scene. The crest draws itself once, then the gate splits open onto the app. */
export function Splash({ done, step }: { done: boolean; step: number }) {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (!done) return setGone(false);
    const timer = setTimeout(() => setGone(true), 480);
    return () => clearTimeout(timer);
  }, [done]);
  if (done && gone) return null;

  return (
    <div className="splash" data-open={done || undefined} aria-hidden={done || undefined}>
      <div className="splash-scene">
        <svg viewBox="0 0 320 320" aria-hidden className="w-[min(18rem,72vw)]" fill="none">
          <defs>
            <radialGradient id="boot-glow"><stop stopColor="var(--x2f9fe6)" stopOpacity=".6" /><stop offset="1" stopColor="var(--x2f9fe6)" stopOpacity="0" /></radialGradient>
            <linearGradient id="boot-metal" x1="0" y1="0" x2="1" y2="1"><stop offset=".36" stopColor="var(--xdff5ff)" /><stop offset=".36" stopColor="var(--x4cc3ff)" /><stop offset=".68" stopColor="var(--x4cc3ff)" /><stop offset=".68" stopColor="var(--x1c5fd0)" /></linearGradient>
            <linearGradient id="boot-face" x1="0" y1="0" x2="0" y2="1"><stop offset=".5" stopColor="var(--x1a3a80)" /><stop offset=".5" stopColor="var(--x12295c)" /></linearGradient>
          </defs>
          <circle cx="160" cy="160" r="158" fill="url(#boot-glow)" className="splash-glow" />
          <circle cx="160" cy="160" r="122" stroke="var(--x4cc3ff)" strokeWidth="5" pathLength="100" className="splash-draw" />
          <path d="M160 50 255 105V215L160 270 65 215V105Z" stroke="#ffb834" strokeWidth="5" strokeLinejoin="round" pathLength="100" className="splash-draw splash-draw-2" />
          <g className="splash-crest">
            <path d="M160 86 220 114V176L160 240 100 176V114Z" fill="url(#boot-metal)" stroke="var(--x070a1e)" strokeWidth="8" strokeLinejoin="round" />
            <path d="M160 97 210 121V172L160 226 110 172V121Z" fill="url(#boot-face)" />
            <path d="M160 97V134L110 121Z M110 172 160 226V206Z" fill="var(--xdff5ff)" fillOpacity=".12" /><path d="M160 97 210 121 160 134Z" fill="var(--xdff5ff)" fillOpacity=".2" />
          </g>
          <path d="M168 122 132 168H155L149 204 190 153H165Z" fill="#ffc348" stroke="var(--x070a1e)" strokeWidth="6" strokeLinejoin="round" className="splash-bolt" />
        </svg>
        <div className="splash-name w-56 text-center">
          <p className="font-display text-4xl font-bold tracking-tight">Fit<span className="text-glow">Quest</span></p>
          <LoadingBar step={done ? 100 : step} />
          <p role="status" className="mt-3 font-display text-mist">{done ? "" : "Summoning your hero…"}</p>
        </div>
      </div>
    </div>
  );
}
