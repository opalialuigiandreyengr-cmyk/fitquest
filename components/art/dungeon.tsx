/** The hall behind the guardian: a swirling gate at the far end, pillars, and a cracked floor. */
export function Dungeon({ tone = "#4cc3ff", className = "" }: { tone?: string; className?: string }) {
  return (
    <svg viewBox="0 0 390 360" preserveAspectRatio="xMidYMid slice" aria-hidden className={className}>
      <defs>
        <radialGradient id="hall-glow" cy=".42"><stop stopColor={tone} stopOpacity=".55" /><stop offset=".5" stopColor="#2a2f86" stopOpacity=".35" /><stop offset="1" stopColor="#04070f" stopOpacity="0" /></radialGradient>
        <linearGradient id="hall-pillar" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#050a15" /><stop offset=".72" stopColor="#14284a" /><stop offset="1" stopColor="#3a6398" /></linearGradient>
        <linearGradient id="hall-floor" x1="0" y1="0" x2="0" y2="1"><stop stopColor={tone} stopOpacity=".4" /><stop offset=".55" stopColor="#0a1730" stopOpacity=".8" /><stop offset="1" stopColor="#04070f" /></linearGradient>
      </defs>
      <path d="M0 0H390V360H0Z" fill="#050916" />
      <path d="M0 0H390V300H0Z" fill="url(#hall-glow)" />
      <g className="hall-gate" fill="none" strokeLinecap="round" stroke={tone}>
        <circle cx="195" cy="138" r="122" strokeOpacity=".25" strokeWidth="2" strokeDasharray="3 11" />
        <path d="M195 30A108 108 0 0 1 303 138M195 246A108 108 0 0 1 87 138" strokeOpacity=".5" strokeWidth="3" />
        <path d="M195 50C268 50 290 128 246 176M195 226C122 226 100 148 144 100" stroke="#dff5ff" strokeOpacity=".35" strokeWidth="5" />
        <path d="M118 84C170 30 262 62 270 132M272 192C220 246 128 214 120 144" strokeOpacity=".35" strokeWidth="9" />
      </g>
      {/* Far pillars, then near ones */}
      {[false, true].map((flip) => (
        <g key={String(flip)} transform={flip ? "matrix(-1 0 0 1 390 0)" : undefined}>
          <path d="M62 0H92V252H62Z" fill="url(#hall-pillar)" opacity=".75" /><path d="M56 238H98L104 258H50ZM56 0H98V12H56Z" fill="#1b3559" opacity=".8" />
          <path d="M-10 0H38V300H-10Z" fill="url(#hall-pillar)" /><path d="M-10 276H46L54 304H-10ZM-10 0H48V20H-10Z" fill="#203e68" />
          <path d="M20 60 30 88 18 110 34 150M24 190 36 214 22 240" fill="none" stroke={tone} strokeOpacity=".7" strokeWidth="1.5" />
          <path d="M70 90 78 112 70 130" fill="none" stroke={tone} strokeOpacity=".5" />
        </g>
      ))}
      <path d="M96 252H294L430 360H-40Z" fill="url(#hall-floor)" />
      <path d="M195 252V360M150 252 92 360M240 252 298 360M110 252-20 340M280 252 410 340M70 276H320M34 306H356" stroke={tone} strokeOpacity=".22" />
      <path d="M150 300 176 312 168 330 206 340M250 290 232 306 262 318" fill="none" stroke={tone} strokeOpacity=".7" strokeWidth="1.5" />
      <path d="M0 0H390L330 34 300 14 262 44 226 12 190 30 150 10 112 42 84 16 50 36Z" fill="#03060d" />
    </svg>
  );
}

/** The hero from behind, facing the guardian, with a blade of light. */
export function HunterBack({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 170 190" aria-hidden className={className}>
      <defs>
        <linearGradient id="back-blade" x1="0" y1="1" x2="1" y2="0"><stop stopColor="#4cc3ff" /><stop offset="1" stopColor="#f4fcff" /></linearGradient>
        <linearGradient id="back-cloak" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#1d3a5f" /><stop offset=".5" stopColor="#0b1729" /><stop offset="1" stopColor="#050a14" /></linearGradient>
        <radialGradient id="back-aura"><stop stopColor="#4cc3ff" stopOpacity=".5" /><stop offset="1" stopColor="#4cc3ff" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="72" cy="126" rx="72" ry="76" fill="url(#back-aura)" className="monster-aura" />
      <path d="M112 112 162 20 158 46 122 120Z" fill="url(#back-blade)" /><path d="M106 110 126 122 122 128 102 116Z" fill="#ffcb5c" />
      <path className="cloak" d="M72 62 100 78 112 112 120 190H20L30 118 44 78Z" fill="url(#back-cloak)" />
      <path className="cloak" d="M44 78 30 118 20 190H46L58 110ZM72 62 66 110 72 190 82 112Z" fill="#26507f" fillOpacity=".5" />
      <path d="M98 84 120 104 112 120 94 108Z" fill="#14294a" />
      <path d="M72 22 92 36 98 62 88 76H56L46 62 52 36Z" fill="#14294a" /><path d="M72 22 52 36 46 62 56 76 64 48Z" fill="#3a6c9e" /><path d="M72 22 64 48 72 76 80 48Z" fill="#1f4167" />
      <path d="M46 62 52 36 72 22 92 36 98 62M44 78 30 118 20 190M100 78 120 104" fill="none" stroke="#b5e6ff" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}
