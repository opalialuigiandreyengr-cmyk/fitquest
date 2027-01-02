"use client";

import { useGear } from "@/components/session";
import { AURAS, type OutfitId } from "@/lib/shop";
import type { BodyId } from "@/lib/look";
import type { Profile } from "@/lib/profile";
import { Living } from "./living";
import vanguardWanderer from "./pictures/vanguard-wanderer.webp";
import vanguardWolf from "./pictures/vanguard-wolf.webp";
import vanguardEclipse from "./pictures/vanguard-eclipse.webp";
import vanguardSun from "./pictures/vanguard-sun.webp";
import rangerWanderer from "./pictures/ranger-wanderer.webp";
import rangerWolf from "./pictures/ranger-wolf.webp";
import rangerEclipse from "./pictures/ranger-eclipse.webp";
import rangerSun from "./pictures/ranger-sun.webp";
import sentinelWanderer from "./pictures/sentinel-wanderer.webp";
import sentinelWolf from "./pictures/sentinel-wolf.webp";
import sentinelEclipse from "./pictures/sentinel-eclipse.webp";
import sentinelSun from "./pictures/sentinel-sun.webp";
import ranger from "./pictures/ranger.webp";
import sentinel from "./pictures/sentinel.webp";
import vanguard from "./pictures/vanguard.webp";
import herVanguard from "./pictures/her-vanguard.webp";
import herVanguardWanderer from "./pictures/her-vanguard-wanderer.webp";
import herVanguardWolf from "./pictures/her-vanguard-wolf.webp";
import herVanguardEclipse from "./pictures/her-vanguard-eclipse.webp";
import herVanguardSun from "./pictures/her-vanguard-sun.webp";
import herRanger from "./pictures/her-ranger.webp";
import herRangerWanderer from "./pictures/her-ranger-wanderer.webp";
import herRangerWolf from "./pictures/her-ranger-wolf.webp";
import herRangerEclipse from "./pictures/her-ranger-eclipse.webp";
import herRangerSun from "./pictures/her-ranger-sun.webp";
import herSentinel from "./pictures/her-sentinel.webp";
import herSentinelWanderer from "./pictures/her-sentinel-wanderer.webp";
import herSentinelWolf from "./pictures/her-sentinel-wolf.webp";
import herSentinelEclipse from "./pictures/her-sentinel-eclipse.webp";
import herSentinelSun from "./pictures/her-sentinel-sun.webp";

const LOOKS: Record<Profile["path"], { src: string; sky: string; ray: string }> = {
  vanguard: { src: vanguard.src, sky: "#1746a8", ray: "#2f86ff" },
  ranger: { src: ranger.src, sky: "#0b5a6b", ray: "#15a08f" },
  sentinel: { src: sentinel.src, sky: "#3a2f8f", ray: "#6a5be0" },
};

/** The same hero in clothes from the shop. */
const DRESSED: Record<Profile["path"], Record<OutfitId, string>> = {
  vanguard: { wanderer: vanguardWanderer.src, wolf: vanguardWolf.src, eclipse: vanguardEclipse.src, sun: vanguardSun.src },
  ranger: { wanderer: rangerWanderer.src, wolf: rangerWolf.src, eclipse: rangerEclipse.src, sun: rangerSun.src },
  sentinel: { wanderer: sentinelWanderer.src, wolf: sentinelWolf.src, eclipse: sentinelEclipse.src, sun: sentinelSun.src },
};

/** The same, drawn as a woman. */
const HER: Record<Profile["path"], Record<OutfitId | "coat", string>> = {
  vanguard: { coat: herVanguard.src, wanderer: herVanguardWanderer.src, wolf: herVanguardWolf.src, eclipse: herVanguardEclipse.src, sun: herVanguardSun.src },
  ranger: { coat: herRanger.src, wanderer: herRangerWanderer.src, wolf: herRangerWolf.src, eclipse: herRangerEclipse.src, sun: herRangerSun.src },
  sentinel: { coat: herSentinel.src, wanderer: herSentinelWanderer.src, wolf: herSentinelWolf.src, eclipse: herSentinelEclipse.src, sun: herSentinelSun.src },
};

/** The hero's picture in what is worn, and the colours behind it. */
export function useHeroLook(path: Profile["path"], look?: Parameters<typeof useGear>[0], drawn?: BodyId) {
  const { aura, outfit, body } = useGear(look), { sky, ray } = aura ? AURAS[aura] : LOOKS[path];
  if ((drawn ?? body) === "woman") return { src: HER[path][outfit ?? "coat"], sky, ray, aura };
  return { src: outfit ? DRESSED[path][outfit] : LOOKS[path].src, sky, ray, aura };
}

/** The hero alone, large, in the clothes they wear. */
export function HeroFace({ path }: { path: Profile["path"] }) {
  return <Living src={useHeroLook(path).src} motion="face" />;
}

/** The hero inside a ring that fills as XP grows. `live` makes it breathe, for where it is shown large. */
export function HunterPortrait({ path, progress, live = false, look, body, className = "" }: { path: Profile["path"]; progress: number; live?: boolean; /** Shows this instead of what is worn. */ look?: Parameters<typeof useGear>[0]; /** Drawn as this one instead of their own. */ body?: BodyId; className?: string }) {
  const { src, aura, ...behind } = useHeroLook(path, look, body);
  // The colours of a path turn with the theme. An aura is its own colour.
  const [sky, ray] = [behind.sky, behind.ray].map((c) => (aura ? c : `var(--x${c.slice(1)})`));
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
        <circle cx="100" cy="100" r="93" stroke="var(--x070a1e)" strokeWidth="17" />
        <circle cx="100" cy="100" r="93" stroke="var(--x21407c)" strokeWidth="9" />
        <circle cx="100" cy="100" r="93" stroke="var(--x4cc3ff)" strokeWidth="9" pathLength="100" strokeDasharray={`${progress * 100} 100`} transform="rotate(-90 100 100)" className="ring-fill" />
        <circle cx="100" cy="100" r="95.5" stroke="var(--xdff5ff)" strokeWidth="2.5" pathLength="100" strokeDasharray={`${progress * 100} 100`} transform="rotate(-90 100 100)" className="ring-fill" />
        <path d="M100-17 110 0 100 9 90 0ZM100 217 110 200 100 191 90 200ZM-17 100 0 90 9 100 0 110ZM217 100 200 90 191 100 200 110Z" fill="#ffb834" stroke="var(--x070a1e)" strokeWidth="3.5" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
