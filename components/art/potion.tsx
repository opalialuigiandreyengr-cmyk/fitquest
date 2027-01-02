const BODY = "M58 20V58L24 112C12 132 24 160 48 160H92C116 160 128 132 116 112L82 58V20Z";
const WAVE = "M-140 0C-122-7-88-7-70 0S-18 7 0 0 52-7 70 0 122 7 140 0 192-7 210 0 262 7 280 0V190H-140Z";

/** Vitality potion. `fill` runs from 0 (empty) to 1 (target reached). */
export function Potion({ fill, className = "" }: { fill: number; className?: string }) {
  const full = fill >= 1;
  const surface = 160 - fill * 112;
  return (
    <svg viewBox="0 0 140 176" aria-hidden className={className}>
      <defs>
        <clipPath id="potion-body"><path d={BODY} /></clipPath>
        <linearGradient id="potion-liquid" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#8fe0ff" /><stop offset=".09" stopColor="#8fe0ff" /><stop offset=".09" stopColor="#2f9bff" /><stop offset=".42" stopColor="#2f9bff" /><stop offset=".42" stopColor="#1c5fd0" /></linearGradient>
        <linearGradient id="potion-metal" x1="0" y1="0" x2="1" y2="1"><stop offset=".3" stopColor="#fff0a8" /><stop offset=".3" stopColor="#ffb834" /><stop offset=".68" stopColor="#ffb834" /><stop offset=".68" stopColor="#c46a1d" /></linearGradient>
        <radialGradient id="potion-glow"><stop stopColor={full ? "#ffcb5c" : "#4cc3ff"} stopOpacity=".45" /><stop offset="1" stopColor="#4cc3ff" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="70" cy="112" rx="70" ry="64" fill="url(#potion-glow)" opacity={0.25 + fill * 0.75} />
      <path d={BODY} fill="#12295c" stroke="#070a1e" strokeWidth="9" strokeLinejoin="round" />
      <g clipPath="url(#potion-body)">
        <g className="potion-level" style={{ transform: `translateY(${fill > 0 ? surface : 176}px)` }}>
          <path d={WAVE} fill="#1746a8" transform="translate(-35 -3)" />
          <path d={WAVE} fill="url(#potion-liquid)" className="potion-wave" />
        </g>
        {fill > 0.12 && (
          <g fill="#dff5ff" fillOpacity=".7">
            <circle className="bubble" cx="54" cy="150" r="2.5" /><circle className="bubble bubble-2" cx="82" cy="154" r="3.5" /><circle className="bubble bubble-3" cx="70" cy="150" r="1.8" />
          </g>
        )}
        <path d="M58 20V58L24 112C16 126 19 142 29 152L44 112 68 62V20Z" fill="#fff" fillOpacity=".16" /><path d="M116 112C128 132 116 160 92 160H76C100 152 108 132 98 108Z" fill="#070a1e" fillOpacity=".28" />
      </g>
      <path d="M100 96h8M98 112h14M100 128h12" stroke="#c9f0ff" strokeOpacity=".6" strokeWidth="2" />
      <path d={BODY} fill="none" stroke="#dff5ff" strokeWidth="3" strokeLinejoin="round" />
      <path d="M34 116c-6 11-5 20 1 27" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" /><path d="M38 152l1 1" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      <path d="M50 16H90V26H50ZM54 52H86L89 60H51Z" fill="url(#potion-metal)" stroke="#070a1e" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M58 2H82L79 16H61Z" fill="#8e4b2b" stroke="#070a1e" strokeWidth="2.5" strokeLinejoin="round" /><path d="M58 2H70V16H61Z" fill="#d98a52" />
      <path d="M70 50 77 58 70 66 63 58Z" fill={full ? "#fff4cf" : "#4cc3ff"} stroke="#070a1e" strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  );
}
