/** The System's core. Dark until a key is saved, then it wakes up. */
export function AiCore({ awake, className = "" }: { awake: boolean; className?: string }) {
  const light = awake ? "#4cc3ff" : "#38597c";
  return (
    <svg viewBox="0 0 160 160" aria-hidden className={className} fill="none">
      <defs>
        <radialGradient id="core-glow"><stop stopColor={light} stopOpacity={awake ? 0.55 : 0.15} /><stop offset="1" stopColor={light} stopOpacity="0" /></radialGradient>
        <linearGradient id="core-gem" x1="0" y1="0" x2="1" y2="1"><stop offset=".34" stopColor={awake ? "#c8f4ff" : "#5c78a8"} /><stop offset=".34" stopColor={awake ? "#4cc3ff" : "#3a5485"} /><stop offset=".64" stopColor={awake ? "#4cc3ff" : "#3a5485"} /><stop offset=".64" stopColor={awake ? "#1c5fd0" : "#22355f"} /></linearGradient>
      </defs>
      <circle cx="80" cy="80" r="78" fill="url(#core-glow)" />
      <circle cx="80" cy="80" r="68" stroke={light} strokeOpacity=".5" strokeWidth="5" strokeDasharray="1.5 7.4" className={awake ? "spin-slow" : ""} />
      <path d="M80 20 132 50V110L80 140 28 110V50Z" fill="#12295c" stroke="#070a1e" strokeWidth="9" strokeLinejoin="round" /><path d="M80 20 132 50V110L80 80Z" fill="#1a3a80" /><path d="M80 20 132 50V110L80 140 28 110V50Z" stroke={light} strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M80 20V44M132 50 111 62M132 110 111 98M80 140V116M28 110 49 98M28 50 49 62" stroke={light} strokeOpacity=".7" strokeWidth="2" />
      <path d="M80 15 85 20 80 25 75 20ZM132 45 137 50 132 55 127 50ZM132 105 137 110 132 115 127 110ZM80 135 85 140 80 145 75 140ZM28 105 33 110 28 115 23 110ZM28 45 33 50 28 55 23 50Z" fill={awake ? "#ffb834" : light} stroke="#070a1e" strokeWidth="2" />
      <path d="M80 44 108 80 80 116 52 80Z" fill="url(#core-gem)" stroke="#070a1e" strokeWidth="4.5" strokeLinejoin="round" />
      <path d="M80 44 68 80 80 116 92 80Z" fill="#fff" fillOpacity={awake ? 0.25 : 0.06} /><path d="M52 80H108" stroke="#fff" strokeOpacity={awake ? 0.8 : 0.15} strokeWidth="2" />
      <path d="M80 72 88 80 80 88 72 80Z" fill={awake ? "#fff" : "#04070f"} />
    </svg>
  );
}
