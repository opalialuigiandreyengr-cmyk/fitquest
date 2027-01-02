const RING = { fill: "none", strokeWidth: 10, pathLength: 100 } as const;

/** A dial broken into a 270 degree sweep. `value` runs from 0 to 1. */
function Dial({ r, value, color }: { r: number; value: number; color: string }) {
  return (
    <g transform="rotate(135 100 100)">
      <circle {...RING} cx="100" cy="100" r={r} stroke="#1d3a5f" strokeOpacity=".75" strokeDasharray="75 25" />
      {value > 0 && <circle {...RING} cx="100" cy="100" r={r} stroke={color} className="ring-fill" strokeDasharray={`${Math.min(1, value) * 75} 100`} />}
    </g>
  );
}

/** The day's feast. Outer dial: calories. Inner dial: protein, gold once its target is reached. */
export function FeastBowl({ kcal, protein, className = "" }: { kcal: number; protein: number; className?: string }) {
  const full = protein >= 1;
  return (
    <svg viewBox="0 0 200 190" aria-hidden className={className}>
      <defs>
        <radialGradient id="feast-glow"><stop stopColor={full ? "#ffcb5c" : "#4cc3ff"} stopOpacity=".4" /><stop offset="1" stopColor="#4cc3ff" stopOpacity="0" /></radialGradient>
        <linearGradient id="feast-kcal" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#2b9be0" /><stop offset="1" stopColor="#b5e6ff" /></linearGradient>
        <linearGradient id="feast-protein" x1="0" y1="0" x2="1" y2="1"><stop stopColor={full ? "#fff0c2" : "#8f7bff"} /><stop offset="1" stopColor={full ? "#ffcb5c" : "#cdb9ff"} /></linearGradient>
        <linearGradient id="feast-bowl" x1="0" y1="0" x2="1" y2="1"><stop offset=".3" stopColor="#6fc4ff" /><stop offset=".3" stopColor="#2f86ff" /><stop offset=".62" stopColor="#2f86ff" /><stop offset=".62" stopColor="#1746a8" /></linearGradient>
        <linearGradient id="feast-rice" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stopColor="#fff" /><stop offset=".55" stopColor="#bcd3f2" /></linearGradient>
        <linearGradient id="feast-meat" x1="0" y1="0" x2="1" y2="1"><stop offset=".5" stopColor="#f09a4e" /><stop offset=".5" stopColor="#b8552a" /></linearGradient>
        <clipPath id="feast-inside"><path d="M40 40H160V104H40Z" /></clipPath>
      </defs>
      <circle cx="100" cy="100" r="96" fill="url(#feast-glow)" />
      <Dial r={88} value={kcal} color="url(#feast-kcal)" />
      <Dial r={73} value={protein} color="url(#feast-protein)" />

      <g fill="none" stroke="#c9f0ff" strokeWidth="2.5" strokeLinecap="round" strokeOpacity=".7">
        <path className="steam" d="M84 58c-6-6 5-10 0-17" /><path className="steam steam-2" d="M101 52c-6-6 5-10 0-17" /><path className="steam steam-3" d="M118 58c-6-6 5-10 0-17" />
      </g>
      <g clipPath="url(#feast-inside)">
        <path d="M56 108C56 84 70 69 86 68 104 66 116 82 118 108Z" fill="url(#feast-rice)" stroke="#070a1e" strokeWidth="3" />
        <path d="M70 84l5-3M82 75l5 2M92 86l5-3M79 93l5 2M101 80l3 4M66 97l5-2" stroke="#7fb2d3" strokeWidth="2" strokeLinecap="round" />
        <path d="M100 90 112 74 130 73 139 84 134 98 106 102Z" fill="url(#feast-meat)" stroke="#070a1e" strokeWidth="3" strokeLinejoin="round" />
        <path d="M112 80l14-2M109 89l20-3" stroke="#ffd09a" strokeOpacity=".7" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M132 104C128 90 136 80 148 78 149 92 145 100 138 106Z" fill="#3ecf8e" stroke="#070a1e" strokeWidth="3" /><path d="M136 102c2-9 5-14 10-20" fill="none" stroke="#c6ffe3" strokeWidth="1.5" />
        <path d="M60 104C48 100 46 91 48 84 58 86 64 92 66 104Z" fill="#2fb37a" stroke="#070a1e" strokeWidth="3" />
      </g>
      <path d="M46 101H154C153 124 139 140 122 145H78C61 140 47 124 46 101Z" fill="url(#feast-bowl)" stroke="#070a1e" strokeWidth="4.5" strokeLinejoin="round" />
      <path d="M57 108C60 122 67 131 77 136" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      <path d="M41 96H159L155 106H45Z" fill="#dff5ff" stroke="#070a1e" strokeWidth="3" strokeLinejoin="round" />
      <path d="M100 113 110 124 100 135 90 124Z" fill={full ? "#ffb834" : "#c8f4ff"} stroke="#070a1e" strokeWidth="3" strokeLinejoin="round" />
      <path d="M82 145H118L114 152H86Z" fill="#1746a8" stroke="#070a1e" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  );
}
