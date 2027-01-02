"use client";

import { useAura } from "@/components/session";
import { AURAS, type AuraId } from "@/lib/shop";
import type { Profile } from "@/lib/profile";
import { Living } from "./living";
import ranger from "./pictures/ranger.webp";
import sentinel from "./pictures/sentinel.webp";
import vanguard from "./pictures/vanguard.webp";

const LOOKS: Record<Profile["path"], { src: string; sky: string; ray: string }> = {
  vanguard: { src: vanguard.src, sky: "#1746a8", ray: "#2f86ff" },
  ranger: { src: ranger.src, sky: "#0b5a6b", ray: "#15a08f" },
  sentinel: { src: sentinel.src, sky: "#3a2f8f", ray: "#6a5be0" },
};

/** The hero inside a ring that fills as XP grows. `live` makes it breathe, for where it is shown large. */
export function HunterPortrait({ path, progress, live = false, aura, className = "" }: { path: Profile["path"]; progress: number; live?: boolean; /** Shows this aura instead of the one being worn. */ aura?: AuraId | null; className?: string }) {
  const worn = useAura();
  const shown = aura === undefined ? worn : aura;
  const { src } = LOOKS[path];
  const { sky, ray } = shown ? AURAS[shown] : LOOKS[path];
  return (
    <div aria-hidden className={`relative aspect-square ${className}`}>
      <svg viewBox="-20 -20 240 240" className="absolute inset-0 size-full">
        <circle cx="100" cy="100" r="86" fill={sky} />
        <g fill={ray} className="spin-slow">{Array.from({ length: 12 }, (_, i) => <path key={i} d="M100 100 92 15A86 86 0 0 1 114 15Z" transform={`rotate(${i * 30} 100 100)`} />)}</g>
      </svg>
      <div className="portrait-face">
        {live ? <Living src={src} motion="face" /> : <img src={src} alt="" draggable={false} className="size-full" />}
      </div>
      <svg viewBox="-20 -20 240 240" className="absolute inset-0 size-full" fill="none">
        <circle cx="100" cy="100" r="93" stroke="#070a1e" strokeWidth="17" />
        <circle cx="100" cy="100" r="93" stroke="#21407c" strokeWidth="9" />
        <circle cx="100" cy="100" r="93" stroke="#4cc3ff" strokeWidth="9" pathLength="100" strokeDasharray={`${progress * 100} 100`} transform="rotate(-90 100 100)" className="ring-fill" />
        <circle cx="100" cy="100" r="95.5" stroke="#dff5ff" strokeWidth="2.5" pathLength="100" strokeDasharray={`${progress * 100} 100`} transform="rotate(-90 100 100)" className="ring-fill" />
        <path d="M100-17 110 0 100 9 90 0ZM100 217 110 200 100 191 90 200ZM-17 100 0 90 9 100 0 110ZM217 100 200 90 191 100 200 110Z" fill="#ffb834" stroke="#070a1e" strokeWidth="3.5" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
