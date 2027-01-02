import { useId } from "react";

const INK = "#070a1e";
const R = 92, AROUND = 2 * Math.PI * R;

/** An hourglass inside a ring. The sand runs down and the ring fills with the real time. `share` is 0 to 1. */
export function FastGlass({ share, running, className = "" }: { share: number; running: boolean; className?: string }) {
  const id = useId();
  const done = share >= 1, top = 88 - 36 * (1 - share), bottom = 168 - 40 * share;
  return (
    <svg viewBox="0 0 220 220" aria-hidden className={className}>
      <defs>
        <clipPath id={`${id}a`}><path d="M78 52H142C142 74 128 90 113 108H107C92 90 78 74 78 52Z" /></clipPath>
        <clipPath id={`${id}b`}><path d="M107 112H113C128 130 142 146 142 168H78C78 146 92 130 107 112Z" /></clipPath>
      </defs>
      <circle cx="110" cy="110" r="108" fill={INK} />
      <circle cx="110" cy="110" r="104" fill="#12295c" />
      <path d="M27 173A104 104 0 0 1 173 27Z" fill="#17367a" />
      <circle cx="110" cy="110" r={R} fill="none" stroke={INK} strokeWidth="18" />
      <circle cx="110" cy="110" r={R} fill="none" stroke="#21407c" strokeWidth="12" />
      {share > 0 && (
        <g fill="none" transform="rotate(-90 110 110)" strokeLinecap="round" strokeDasharray={`${AROUND * share} ${AROUND}`}>
          <circle cx="110" cy="110" r={R} stroke={done ? "#ffb834" : "#2f93d6"} strokeWidth="12" />
          <circle cx="110" cy="110" r={R + 3} stroke={done ? "#fff0a8" : "#a8e6ff"} strokeWidth="3" strokeDasharray={`${2 * Math.PI * (R + 3) * share} 999`} />
        </g>
      )}
      <circle cx="110" cy="110" r="80" fill="#0b1738" stroke={INK} strokeWidth="4" />
      {/* Glass */}
      <path d="M74 48H146C146 76 131 92 117 110 131 128 146 144 146 172H74C74 144 89 128 103 110 89 92 74 76 74 48Z" fill="#24508f" stroke={INK} strokeWidth="9" strokeLinejoin="round" />
      <path d="M74 48H146C146 76 131 92 117 110 131 128 146 144 146 172H74C74 144 89 128 103 110 89 92 74 76 74 48Z" fill="#24508f" stroke="#a8e6ff" strokeWidth="3" strokeLinejoin="round" />
      <g clipPath={`url(#${id}a)`}>
        <path d={`M70 ${top}Q110 ${top + 7} 150 ${top}V112H70Z`} fill="#ffb834" /><path d={`M116 ${top + 5}L150 ${top + 1}V112H108Z`} fill="#d9822b" />
        <path d={`M70 ${top}Q110 ${top + 7} 150 ${top}V${top + 3}Q110 ${top + 11} 70 ${top + 3}Z`} fill="#fff0a8" />
      </g>
      <g clipPath={`url(#${id}b)`}>
        {share > 0 && <><path d={`M66 172 110 ${bottom - 8} 154 172Z`} fill="#ffb834" /><path d={`M110 ${bottom - 8} 154 172H118Z`} fill="#d9822b" /><path d={`M72 168 110 ${bottom - 8} 112 ${bottom - 4} 80 168Z`} fill="#fff0a8" /></>}
        {running && !done && <path className="sand" d="M110 108V170" stroke="#ffd36b" strokeWidth="3" strokeDasharray="5 5" />}
      </g>
      <path d="M82 58C83 72 89 82 97 92M84 162C85 150 90 140 97 131" fill="none" stroke="#e9fbff" strokeWidth="5" strokeLinecap="round" />
      {/* Caps */}
      {[38, 170].map((y) => (
        <g key={y} stroke={INK} strokeWidth="4" strokeLinejoin="round">
          <path d={`M66 ${y}H154V${y + 13}H66Z`} fill="#c46a1d" /><path d={`M68 ${y + 2}H152V${y + 6}H68Z`} fill="#ffc348" stroke="none" />
          <path d={`M110 ${y} 117 ${y + 6.5} 110 ${y + 13} 103 ${y + 6.5}Z`} fill="#4cc3ff" strokeWidth="3" />
        </g>
      ))}
    </svg>
  );
}
