import { useId } from "react";

const TIERS = {
  E: { wings: 0, light: "#c9def2", mid: "#6f94b8", dark: "#1b3048" },
  D: { wings: 1, light: "#c8f0ff", mid: "#4cc3ff", dark: "#0c3858" },
  C: { wings: 2, light: "#cffff0", mid: "#45d9ac", dark: "#0b4436" },
  B: { wings: 3, light: "#e6dcff", mid: "#a78bff", dark: "#2c2067" },
  A: { wings: 4, light: "#ffe0cf", mid: "#ff8f5e", dark: "#5c2312" },
  S: { wings: 5, light: "#fff4cf", mid: "#ffcb5c", dark: "#5f420c" },
} as const;
export type Rank = keyof typeof TIERS;

/** The crest gains a pair of blades with every rank. */
export function RankCrest({ rank, className = "" }: { rank: Rank; className?: string }) {
  const id = useId();
  const { wings, light, mid, dark } = TIERS[rank];
  const blades = Array.from({ length: wings }, (_, i) => {
    const y = 82 - i * 12;
    const reach = 50 - Math.abs(i - 2) * 5;
    return `M${98 - i * 1.5} ${y + 8} L${98 + reach} ${y - 20 - i * 4} L${100 - i} ${y - 7}Z`;
  });
  return (
    <svg viewBox="0 0 160 140" role="img" aria-label={`Rank ${rank}`} className={className}>
      <defs>
        <linearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="1">
          <stop offset=".36" stopColor={light} /><stop offset=".36" stopColor={mid} /><stop offset=".7" stopColor={mid} /><stop offset=".7" stopColor={dark} />
        </linearGradient>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1">
          <stop offset=".5" stopColor={dark} /><stop offset=".5" stopColor="#0a1029" />
        </linearGradient>
        <radialGradient id={`${id}g`}><stop stopColor={mid} stopOpacity=".5" /><stop offset="1" stopColor={mid} stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="80" cy="70" rx="78" ry="66" fill={`url(#${id}g)`} />
      {[1, -1].map((side) => (
        <g key={side} transform={side === -1 ? "matrix(-1 0 0 1 160 0)" : undefined}>
          {blades.map((d) => <path key={d} d={d} fill={`url(#${id}m)`} stroke="#070a1e" strokeWidth="3" strokeLinejoin="round" />)}
        </g>
      ))}
      <path d="M80 9 91 24H69Z" fill={light} stroke="#070a1e" strokeWidth="3" strokeLinejoin="round" />
      <path d="M80 20 118 38V80L80 124 42 80V38Z" fill={`url(#${id}m)`} stroke="#070a1e" strokeWidth="4" strokeLinejoin="round" />
      <path d="M80 28 111 43V77L80 113 49 77V43Z" fill={`url(#${id}f)`} />
      <path d="M80 28 111 43 80 50 49 43Z" fill={light} fillOpacity=".16" />
      <path d="M80 28V50L49 43ZM49 77 80 113V100Z" fill={light} fillOpacity=".1" />
      <path d="M54 46V75L80 105 106 75V46" fill="none" stroke={mid} strokeOpacity=".5" />
      <text x="80" y="84" textAnchor="middle" className="font-display font-bold" fontSize="44" fontStyle="italic" fill="#fff" stroke="#070a1e" strokeWidth="5" paintOrder="stroke" strokeLinejoin="round">{rank}</text>
    </svg>
  );
}
