import { useId } from "react";
import type { Profile } from "@/lib/profile";

const WEAPON = {
  vanguard: (
    <g>
      {[1, -1].map((s) => (
        <g key={s} transform={s === -1 ? "matrix(-1 0 0 1 200 0)" : undefined}>
          <g transform="translate(146 88) rotate(24)">
            <path d="M-9 4H9V80H-9Z" fill="#9fcdf0" /><path d="M0 4H9V80H0Z" fill="#4f7fae" />
            <path d="M-4-32H4V0H-4Z" fill="#2c5885" /><path d="M-4-26 4-20M-4-18 4-12M-4-10 4-4" stroke="#9fcdf0" strokeWidth="1.5" />
            <path d="M-22-5-16 5H16L22-5 12-2H-12Z" fill="#ffcb5c" /><path d="M0 5H16L22-5 12-2H0Z" fill="#c98f2b" />
            <path d="M0-46 7-38 0-30-7-38Z" fill="#ffcb5c" /><path d="M0-46 7-38 0-30Z" fill="#c98f2b" />
          </g>
        </g>
      ))}
    </g>
  ),
  ranger: (
    <g fill="none">
      <path d="M128 20C176 40 184 104 156 152" stroke="#7fb4de" strokeWidth="5" />
      <path d="M128 20C176 40 184 104 156 152" stroke="#e3f3ff" strokeWidth="1" />
      <path d="M128 20 156 152" stroke="#4cc3ff" />
      <path d="M52 34 72 92M62 28 80 88M42 42 64 96" stroke="#7fb4de" strokeWidth="2" />
      <path d="m48 24 8 10-8 2ZM58 18l8 10-8 2ZM38 32l8 10-8 2Z" fill="#ffcb5c" />
    </g>
  ),
  sentinel: (
    <g>
      {[1, -1].map((s) => (
        <g key={s} transform={s === -1 ? "matrix(-1 0 0 1 200 0)" : undefined}>
          <path d="M136 120 186 44 176 102Z" fill="#6ba3d2" /><path d="M136 130 192 84 174 130Z" fill="#45759f" /><path d="M130 110 164 26 160 84Z" fill="#9fcdf0" />
        </g>
      ))}
    </g>
  ),
};

/** Hooded hunter inside a HUD ring. The ring fills as XP grows. */
export function HunterPortrait({ path, progress, className = "" }: { path: Profile["path"]; progress: number; className?: string }) {
  const id = useId();
  const url = (name: string) => `url(#${id}${name})`;
  return (
    <svg viewBox="-20 -20 240 240" aria-hidden className={className}>
      <defs>
        <radialGradient id={`${id}bg`} cy=".38"><stop stopColor="#1f6fae" /><stop offset=".55" stopColor="#0d2b4d" /><stop offset="1" stopColor="#060e1c" /></radialGradient>
        <linearGradient id={`${id}ring`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#b5e6ff" /><stop offset="1" stopColor="#2b9be0" /></linearGradient>
        <linearGradient id={`${id}fade`} x1="0" y1="0" x2="0" y2="1"><stop offset=".6" stopColor="#060e1c" stopOpacity="0" /><stop offset="1" stopColor="#060e1c" /></linearGradient>
        <radialGradient id={`${id}eye`}><stop stopColor="#4cc3ff" stopOpacity=".9" /><stop offset="1" stopColor="#4cc3ff" stopOpacity="0" /></radialGradient>
        <clipPath id={`${id}clip`}><circle cx="100" cy="100" r="84" /></clipPath>
      </defs>

      <circle cx="100" cy="100" r="84" fill={url("bg")} />
      <g clipPath={url("clip")}>
        <path d="M100 100 60-10H84ZM100 100 130-10H168ZM100 100-10 40V80ZM100 100 210 50V96Z" fill="#4cc3ff" fillOpacity=".09" />
        {WEAPON[path]}
        {/* Cloak and shoulders */}
        <path d="M100 36 130 52 144 90 138 120 168 138 186 190H14L32 138 62 120 56 90 70 52Z" fill="#0a1526" />
        <path d="M62 120 32 138 14 190H62L84 150Z" fill="#1b3a5e" /><path d="M138 120 168 138 186 190H138L116 150Z" fill="#10243d" />
        <path d="M62 120 32 138 66 146Z" fill="#3a6c9e" /><path d="M138 120 168 138 134 146Z" fill="#22456b" />
        <path d="M32 138 66 146 48 190H14Z" fill="#254c76" /><path d="M168 138 134 146 152 190H186Z" fill="#162f4e" />
        {/* Chest plate */}
        <path d="M66 146 100 134 134 146 124 190H76Z" fill="#0e2038" />
        <path d="M66 146 100 134V190H76Z" fill="#17304f" />
        <path d="M100 146 109 160 100 178 91 160Z" fill="#4cc3ff" /><path d="M100 146V178L91 160Z" fill="#c8f0ff" />
        {/* Hood */}
        <path d="M100 36 70 52 56 90 62 120 76 104 80 74 100 60Z" fill="#2c5885" />
        <path d="M100 36 130 52 144 90 138 120 124 104 120 74 100 60Z" fill="#183555" />
        <path d="M100 36 70 52 80 74 100 60Z" fill="#4a84b9" /><path d="M100 36 130 52 120 74 100 60Z" fill="#28527e" />
        <path d="M56 90 62 120 76 104Z" fill="#1d4166" /><path d="M144 90 138 120 124 104Z" fill="#10263f" />
        {/* Face in shadow, with an armoured mask */}
        <path d="M100 60 120 74 124 104 114 126 100 136 86 126 76 104 80 74Z" fill="#040912" />
        <path d="M80 110 100 117V136L86 126Z" fill="#213f60" /><path d="M120 110 100 117V136L114 126Z" fill="#142b46" />
        <path d="M90 119 97 121M90 124 97 127M110 119 103 121M110 124 103 127" stroke="#4cc3ff" strokeOpacity=".65" />
        <ellipse cx="89" cy="99" rx="15" ry="9" fill={url("eye")} /><ellipse cx="111" cy="99" rx="15" ry="9" fill={url("eye")} />
        <path d="M81 95 96 101 94 104 84 101ZM119 95 104 101 106 104 116 101Z" fill="#effaff" />
        {/* Rim light */}
        <path d="M62 120 56 90 70 52 100 36 130 52" fill="none" stroke="#a9dcff" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M14 190 32 138 62 120" fill="none" stroke="#7ec3f2" strokeWidth="1.5" />
        <rect y="16" width="200" height="170" fill={url("fade")} />
      </g>

      {/* HUD rings */}
      <circle cx="100" cy="100" r="84" fill="none" stroke="#4cc3ff" strokeOpacity=".45" />
      <circle cx="100" cy="100" r="93" fill="none" stroke="#1d3a5f" strokeWidth="6" />
      <circle cx="100" cy="100" r="93" fill="none" stroke={url("ring")} strokeWidth="6" pathLength="100" strokeDasharray={`${progress * 100} 100`} transform="rotate(-90 100 100)" className="ring-fill" />
      <circle cx="100" cy="100" r="104" fill="none" stroke="#4cc3ff" strokeOpacity=".4" strokeWidth="5" strokeDasharray="1 8.075" className="spin-slow" />
      <path d="M100-16 106-6H94ZM100 216 106 206H94ZM-16 100-6 94V106ZM216 100 206 94V106Z" fill="#4cc3ff" />
    </svg>
  );
}
