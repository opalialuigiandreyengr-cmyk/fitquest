/** The streak's mana flame. A dim ember until today counts, then it burns. */
export function StreakFlame({ count, lit, className = "" }: { count: number; lit: boolean; className?: string }) {
  const outer = "M70 6C76 30 104 44 112 76 120 110 98 142 70 142S20 110 28 78C31 64 40 56 44 42 52 48 56 56 57 64 68 48 72 28 70 6Z";
  return (
    <svg viewBox="0 0 140 156" aria-hidden className={className}>
      <defs>
        <linearGradient id="flame-out" x1="0" y1="0" x2="0" y2="1">
          <stop offset=".34" stopColor={lit ? "#3f8cff" : "#3a5485"} /><stop offset=".34" stopColor={lit ? "#2468e0" : "#2b4170"} /><stop offset=".72" stopColor={lit ? "#2468e0" : "#2b4170"} /><stop offset=".72" stopColor={lit ? "#1746a8" : "#1f315a"} />
        </linearGradient>
        <radialGradient id="flame-glow"><stop stopColor="#4cc3ff" stopOpacity={lit ? 0.55 : 0.12} /><stop offset="1" stopColor="#4cc3ff" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="70" cy="92" rx="70" ry="62" fill="url(#flame-glow)" />
      <path d="M26 138 70 152 114 138 70 126Z" fill="#12295c" stroke={lit ? "#ffb834" : "#3a5485"} strokeWidth="4" strokeLinejoin="round" />
      <g className={lit ? "flame" : ""}>
        <path d={outer} fill="url(#flame-out)" stroke="#070a1e" strokeWidth="5" strokeLinejoin="round" />
        <path d="M72 34C76 52 92 62 99 82 106 106 92 132 70 132S34 108 42 84C46 72 54 66 57 76 68 64 74 50 72 34Z" fill={lit ? "#4cc3ff" : "#4a679c"} />
        <path d="M71 54C76 66 88 74 92 92 96 112 84 130 70 130S44 112 50 92C54 82 66 72 71 54Z" fill={lit ? "#e9fbff" : "#6681b3"} />
        <path d="M98 66 106 84 96 74ZM36 76 40 62 46 72Z" fill="#fff" fillOpacity={lit ? 0.5 : 0.1} />
      </g>
      {lit && <path className="flame-spark" d="M112 34 115 40 112 46 109 40ZM28 24 30 29 28 34 26 29Z" fill="#ffcb5c" />}
      <path d="M70 64C78 76 96 86 96 108A26 26 0 0 1 44 108C44 90 64 82 70 64Z" fill="#070a1e" fillOpacity=".92" transform="translate(7 10.5) scale(.9)" />
      <text x="70" y="121" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="700" fontSize={count > 99 ? 24 : 32} fill={lit ? "#fff" : "#a9c3dd"}>{count}</text>
    </svg>
  );
}
