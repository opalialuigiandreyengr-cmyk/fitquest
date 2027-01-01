"use client";

import { useEffect, useState } from "react";

/** Opening scene. The crest draws itself once, then the gate splits open onto the app. */
export function Splash({ done }: { done: boolean }) {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (!done) return setGone(false);
    const timer = setTimeout(() => setGone(true), 650);
    return () => clearTimeout(timer);
  }, [done]);
  if (done && gone) return null;

  return (
    <div className="splash" data-open={done || undefined} aria-hidden={done || undefined}>
      <div className="splash-scene">
        <svg viewBox="0 0 320 320" aria-hidden className="w-[min(18rem,72vw)]" fill="none">
          <defs>
            <radialGradient id="boot-glow"><stop stopColor="#2f9fe6" stopOpacity=".6" /><stop offset="1" stopColor="#2f9fe6" stopOpacity="0" /></radialGradient>
            <linearGradient id="boot-metal" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#dff5ff" /><stop offset=".5" stopColor="#4cc3ff" /><stop offset="1" stopColor="#0c3858" /></linearGradient>
            <linearGradient id="boot-face" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#12365c" /><stop offset="1" stopColor="#050b16" /></linearGradient>
          </defs>
          <circle cx="160" cy="160" r="158" fill="url(#boot-glow)" className="splash-glow" />
          <circle cx="160" cy="160" r="122" stroke="#4cc3ff" strokeOpacity=".5" strokeWidth="2" pathLength="100" className="splash-draw" />
          <path d="M160 50 255 105V215L160 270 65 215V105Z" stroke="#4cc3ff" strokeWidth="2" pathLength="100" className="splash-draw splash-draw-2" />
          <g className="splash-crest">
            <path d="M160 86 220 114V176L160 240 100 176V114Z" fill="url(#boot-metal)" />
            <path d="M160 97 210 121V172L160 226 110 172V121Z" fill="url(#boot-face)" />
            <path d="M160 97V134L110 121Z M110 172 160 226V206Z" fill="#dff5ff" fillOpacity=".12" /><path d="M160 97 210 121 160 134Z" fill="#dff5ff" fillOpacity=".2" />
          </g>
          <path d="M168 122 132 168H155L149 204 190 153H165Z" fill="url(#boot-metal)" className="splash-bolt" />
        </svg>
        <div className="splash-name w-56 text-center">
          <p className="font-display text-4xl font-bold tracking-tight">Fit<span className="text-glow">Quest</span></p>
          <div aria-hidden className="xp-bar boot-bar mt-4"><div /></div>
          <p role="status" className="mt-3 font-display text-mist">{done ? "" : "Summoning your hero…"}</p>
        </div>
      </div>
    </div>
  );
}
