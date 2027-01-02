/** Seven blades around a core, Monday at the top. Each grows with the share of that day's quests. Null is a day without a result. */
export function WeekCrest({ days, score, className = "" }: { days: (number | null)[]; score: number | null; className?: string }) {
  return (
    <svg viewBox="0 0 240 240" role="img" aria-label={score === null ? "No score yet" : `Week score ${score}%`} className={className}>
      <circle cx="120" cy="120" r="112" fill="var(--x0a1738)" stroke="var(--x21407c)" strokeWidth="2" />
      {days.map((share, i) => {
        const tip = 66 + (share ?? 0) * 44, wide = 15, full = share === 1;
        return (
          <g key={i} transform={`rotate(${(i * 360) / 7} 120 120)`}>
            <path d="M120 10 135 62 120 74 105 62Z" fill="var(--x12275a)" stroke="var(--x070a1e)" strokeWidth="3" strokeLinejoin="round" opacity={share === null ? 0.45 : 1} />
            {!!share && (
              <g className="crest-blade" style={{ animationDelay: `${i * 60}ms` }}>
                <path d={`M120 ${120 - tip} ${120 + wide} 62 120 76 ${120 - wide} 62Z`} fill={full ? "#ffb834" : "var(--x2f86ff)"} stroke="var(--x070a1e)" strokeWidth="3" strokeLinejoin="round" />
                <path d={`M120 ${120 - tip} 120 76 ${120 - wide} 62Z`} fill={full ? "#ffe6a3" : "var(--x8fdcff)"} />
              </g>
            )}
          </g>
        );
      })}
      <path d="M120 70 163.3 95V145L120 170 76.7 145V95Z" fill="var(--x070a1e)" stroke="var(--x4cc3ff)" strokeWidth="4" strokeLinejoin="round" />
      <path d="M120 78 156 99V120H84V99Z" fill="var(--x12295c)" />
      <text x="120" y="132" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="700" fontSize="34" fill="#fff">{score === null ? "–" : `${score}%`}</text>
    </svg>
  );
}
