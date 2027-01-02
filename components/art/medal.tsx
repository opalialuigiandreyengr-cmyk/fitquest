import type { Family } from "@/lib/badges";

/** Lit side, shaded side, edge and back plate. Every tier is rarer and grander. */
const METALS = [
  { light: "#f0b184", mid: "#c9743f", dark: "#6b3016", plate: "#3a1a12", trim: "#ffd9bd" },
  { light: "#eef7ff", mid: "#9db6d6", dark: "#4a6087", plate: "#1d2c4d", trim: "#ffffff" },
  { light: "#fff0b0", mid: "#ffc037", dark: "#a8650b", plate: "#4a2a08", trim: "#fffbe6" },
  { light: "#e9dcff", mid: "#a56bff", dark: "#4b1fa3", plate: "#1e0f4a", trim: "#8ff3ff" },
] as const;
const INK = { stroke: "#070a1e", strokeWidth: 3, strokeLinejoin: "round", strokeLinecap: "round" } as const;

/** One picture for each family, in a box of 48. */
const EMBLEMS: Record<Family, React.ReactNode> = {
  streak: <><path {...INK} fill="#ff7a2f" d="M25 1C27 13 40 19 40 32A16 15 0 0 1 8 32C8 24 14 21 15 12 20 15 21 18 21 21 25 16 27 9 25 1Z" /><path fill="#ffb23e" d="M25 12C27 20 35 24 35 33A11 11 0 0 1 13 33C13 28 17 26 18 21L22 26C26 22 26 17 25 12Z" /><path fill="#fff1b8" d="M24 25C26 30 31 31 30 37A6 6 0 0 1 18 37C18 32 23 30 24 25Z" /></>,
  quests: <><path {...INK} fill="#f4e3bf" d="M10 7H38V40H10Z" /><path fill="#d9bf8e" d="M24 7H38V40H24Z" opacity=".55" /><path {...INK} fill="#c9935a" d="M5 3H43V11H5ZM5 37H43V45H5Z" /><path fill="#e6b97f" d="M7 5H41V7H7ZM7 39H41V41H7Z" /><path d="m16 24 6 6 11-13" fill="none" stroke="#070a1e" strokeWidth="8" strokeLinejoin="round" strokeLinecap="round" /><path d="m16 24 6 6 11-13" fill="none" stroke="#2f86ff" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" /></>,
  full: <><path {...INK} fill="#ffd34d" d="M24 1 31 16 47 17.500 35 28.500 38.500 45 24 36.500 9.500 45 13 28.500 1 17.500 17 16Z" /><path fill="#fff3b0" d="M24 5V24L5.500 19 18.500 18ZM24 24 12.500 41 15.500 29.500Z" /><path fill="#e0921a" d="M24 24 42 19 33 27.500ZM24 24V34L35.500 41Z" /></>,
  gates: <><path {...INK} fill="#8b9cc4" d="M3 46V23A21 21 0 0 1 45 23V46Z" /><path fill="#c3d0ee" d="M5.500 44V23A18.500 18.500 0 0 1 24 4.500V11A13 13 0 0 0 11 24V44Z" /><path {...INK} fill="#1670e0" d="M12 46V24A12 12 0 0 1 36 24V46Z" /><path fill="#63d2ff" d="M24 15C32 16 34 25 29 31 24 36 17 33 18 27 19 23 24 22 26 25 23 25 22 28 24 29 28 28 28 21 23 20 16 20 14 28 16 36 12 28 15 16 24 15Z" /><path d="M8 17 13 20M16 7.500 18.500 12.500M32 7.500 29.500 12.500M40 17 35 20" {...INK} strokeWidth="2" /></>,
  bosses: <><path {...INK} fill="#ffd9a0" d="M14 17C4 17 1 9 3 1 7 8 13 9 19 9ZM34 17C44 17 47 9 45 1 41 8 35 9 29 9Z" /><path {...INK} fill="#e8403f" d="M24 6C35 6 40 14 40 22 40 29 37 32 34 34L32 42 27 39 24 46 21 39 16 42 14 34C11 32 8 29 8 22 8 14 13 6 24 6Z" /><path fill="#ff8266" d="M24 8C15 8 10.500 15 10.500 22 10.500 27 12 30 15 32 14 22 17 13 24 8Z" /><path {...INK} strokeWidth="2" fill="#ffe86b" d="M12 20 22 25 20 30 14 28ZM36 20 26 25 28 30 34 28Z" /><path d="M22 34 24 32 26 34" fill="none" {...INK} strokeWidth="2" /></>,
  steps: <><path {...INK} fill="#eaf7ff" d="M12 10C6 10 2 7 1 3 1 14 4 20 12 22Z" /><path {...INK} fill="#b9683a" d="M12 6H29V23C33 28 45 27 46 37V41H10V31C14 22 12 15 12 6Z" /><path fill="#db8f59" d="M14 8H19V22C19 30 15 32 13 38H12V31C15.500 22 14 15 14 8Z" /><path {...INK} fill="#f2e6cf" d="M9 2H32V10H9Z" /><path {...INK} fill="#2c3b63" d="M8 38H47V45H8Z" /><path d="M24 20H29M23 26H31" {...INK} stroke="#ffe3bd" strokeWidth="2.500" /></>,
  water: <><path {...INK} fill="#2f86ff" d="M24 1C31 13 41 21 41 31A17 16 0 0 1 7 31C7 21 17 13 24 1Z" /><path fill="#7fd6ff" d="M24 6C17 16 9.500 23 9.500 31 9.500 36 12 40 16 42.500 11 32 20 20 24 6Z" /><path fill="#fff" d="M31 27C35 30 35 36 30 39 32 35 32 31 31 27Z" /></>,
  protein: <><path {...INK} fill="#fdfdf5" d="M8 26C9 14 16 9 24 9S39 14 40 26Z" /><path fill="#dbe4f2" d="M28 10C36 12 38.500 18 38.500 25H30C32 19 31 14 28 10Z" /><path {...INK} strokeWidth="2.500" fill="#ffc037" d="M24 11A7 5.500 0 1 1 23.900 11Z" /><path fill="#fff1b8" d="M21 13C23 12 25 12.500 25 13.500 24 14.500 21 15 20 15.500Z" /><path {...INK} fill="#e04e5c" d="M3 24H45C45 37 36 44 24 44S3 37 3 24Z" /><path fill="#ff8d8d" d="M6 27H18C17 34 19 39 22 41.500 13 41 7 35 6 27Z" /><path d="M14 33 18 37 22 33 26 37 30 33 34 37" fill="none" stroke="#ffe3a8" strokeWidth="2.500" strokeLinejoin="round" /></>,
  sleep: <><path {...INK} fill="#c9b8ff" d="M29 2A22 22 0 1 0 46 32 18 18 0 0 1 29 2Z" /><path fill="#f3eeff" d="M22 5A19 19 0 0 0 10 36 22 22 0 0 1 22 5Z" /><path {...INK} strokeWidth="2.500" fill="#ffe27a" d="M37 7 39.500 13.500 46 16 39.500 18.500 37 25 34.500 18.500 28 16 34.500 13.500Z" /></>,
  level: <><path {...INK} fill="#ffcf4a" d="M3 12 14 22 24 4 34 22 45 12 40 39H8Z" /><path fill="#fff0a8" d="M6 17 14 25 24 8V37H10Z" /><path {...INK} fill="#e08a1a" d="M7 37H41V45H7Z" /><path {...INK} strokeWidth="2" fill="#ff5a6e" d="M24 24 29 30 24 36 19 30Z" /><path fill="#ffc3c9" d="M24 26V34L20.500 30Z" /></>,
};

const wing = (y: number, reach: number) => `M84 ${y} L${60 + reach} ${y - 16} L${52 + reach} ${y + 1} L${56 + reach - 4} ${y + 4} L82 ${y + 16}Z`;

/** A badge. A locked one is a dark shape of what it will be. */
export function Medal({ family, tier, locked, className = "" }: { family: Family; tier: number; locked?: boolean; className?: string }) {
  const m = METALS[tier - 1];
  const both = (node: React.ReactNode) => <>{node}<g transform="matrix(-1 0 0 1 120 0)">{node}</g></>;
  return (
    <svg viewBox="0 0 120 120" aria-hidden className={`medal ${className}`} data-locked={locked || undefined} data-tier={tier}>
      {tier === 4 && Array.from({ length: 12 }, (_, i) => <path key={i} d={i % 2 ? "M60 60 55 9 60 2 65 9Z" : "M60 60 56 17 60 11 64 17Z"} transform={`rotate(${i * 30} 60 60)`} fill={i % 2 ? "#a56bff" : "#8ff3ff"} {...INK} strokeWidth="2" />)}
      {tier >= 2 && both(<path d={wing(tier === 2 ? 54 : 48, 59)} fill={m.mid} {...INK} />)}
      {tier >= 3 && both(<><path d={wing(70, 50)} fill={m.dark} {...INK} /><path d={`M86 50 ${60 + 52} 36 ${52 + 52} 48Z`} fill={m.light} /></>)}
      {tier === 1 && <><path d="M42 84 36 114 48 106 56 114V90ZM78 84 84 114 72 106 64 114V90Z" fill="#2f5fc4" {...INK} /><path d="M45 88 41 107 48 102 53 106V91Z" fill="#6fa4ff" /></>}
      <path d="M60 10 100 30V72L60 108 20 72V30Z" fill={m.mid} {...INK} strokeWidth="4" />
      <path d="M60 12.500V105L22 71V31.500Z" fill={m.light} />
      <path d="M60 105 98 71 89 67 60 94 31 67 22 71Z" fill={m.dark} />
      <path d="M60 21 90 36V67L60 94 30 67V36Z" fill={m.plate} {...INK} strokeWidth="2.500" />
      <path d="M60 23 88 37 34 65 32 63V37Z" fill={m.mid} opacity=".28" />
      {tier >= 3 && <path d="M46 14 42 1 53 8 60 -2 67 8 78 1 74 14 60 20Z" transform="translate(0 4)" fill={m.trim} {...INK} strokeWidth="2.500" />}
      <svg x="33" y="30" width="54" height="54" viewBox="-2 -2 52 52">{EMBLEMS[family]}</svg>
      {tier >= 2 && <path d="M60 99 66 105 60 112 54 105Z" fill={m.trim} {...INK} strokeWidth="2.500" />}
    </svg>
  );
}
