const TRAIL: [number, number][] = [[18, 132], [78, 132], [112, 112], [70, 96], [146, 84], [196, 96], [172, 66], [236, 58], [272, 30]];

function along(progress: number): [number, number] {
  const lengths = TRAIL.slice(1).map(([x, y], i) => Math.hypot(x - TRAIL[i][0], y - TRAIL[i][1]));
  let left = progress * lengths.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lengths.length; i++) {
    if (left <= lengths[i]) {
      const t = left / lengths[i];
      return [TRAIL[i][0] + (TRAIL[i + 1][0] - TRAIL[i][0]) * t, TRAIL[i][1] + (TRAIL[i + 1][1] - TRAIL[i][1]) * t];
    }
    left -= lengths[i];
  }
  return TRAIL[TRAIL.length - 1];
}

/** Mountain trail from the starting weight to the goal. */
export function JourneyMap({ progress, label, className = "" }: { progress: number; label: string; className?: string }) {
  const [x, y] = along(progress);
  const points = TRAIL.join(" ");
  return (
    <svg viewBox="0 0 320 150" role="img" aria-label={label} className={`overflow-visible ${className}`}>
      <defs>
        <radialGradient id="peak-glow"><stop stopColor="#ffcb5c" stopOpacity=".5" /><stop offset="1" stopColor="#ffcb5c" stopOpacity="0" /></radialGradient>
        <radialGradient id="you-glow"><stop stopColor="var(--x4cc3ff)" stopOpacity=".8" /><stop offset="1" stopColor="var(--x4cc3ff)" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="272" cy="26" r="50" fill="url(#peak-glow)" />
      <path d="M0 150V96L30 62 58 84 112 26 158 78 206 24 250 90V150Z" fill="var(--x1b2f70)" stroke="var(--x070a1e)" strokeWidth="3" strokeLinejoin="round" />
      <path d="M112 26 130 46 118 54 106 46 95 45ZM206 24 222 48 210 46 200 52 189 43Z" fill="var(--x9db4ea)" />
      <path d="M0 150V122L36 92 68 80 108 90 144 70 170 50 200 62 234 44 250 48 272 30 320 92V150Z" fill="var(--x2a4fa8)" stroke="var(--x070a1e)" strokeWidth="3" strokeLinejoin="round" />
      <path d="M68 80 108 90 92 108 76 98ZM170 50 200 62 188 84 176 70Z" fill="var(--x5c86e0)" />
      <path d="M272 30 320 92V150H286L296 104 278 84Z" fill="var(--x1a3277)" />
      <path d="M272 30 288 51 280 58 272 50 262 60 252 52Z" fill="var(--xdff2ff)" />
      <polyline points={points} fill="none" stroke="var(--x070a1e)" strokeWidth="8" strokeLinejoin="round" strokeLinecap="round" />
      <polyline points={points} fill="none" stroke="var(--xc9dcff)" strokeWidth="2.5" strokeDasharray="1 6" strokeLinejoin="round" strokeLinecap="round" />
      {progress > 0 && <polyline points={points} fill="none" stroke="var(--x4cc3ff)" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" pathLength="100" strokeDasharray={`${progress * 100} 200`} />}
      <path d="M272 32V2" stroke="var(--x070a1e)" strokeWidth="6" /><path d="M272 3H299L291 11 299 20H272Z" fill="#ffb834" stroke="var(--x070a1e)" strokeWidth="3" strokeLinejoin="round" /><path d="M272 12H290L299 20H272Z" fill="#e07f1c" /><path d="M272 32V2" stroke="#fff" strokeWidth="2.5" />
      <circle cx={x} cy={y} r="17" fill="url(#you-glow)" />
      <path d={`M${x} ${y - 9} ${x + 7} ${y} ${x} ${y + 9} ${x - 7} ${y}Z`} fill="var(--xeffaff)" stroke="var(--x070a1e)" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  );
}
