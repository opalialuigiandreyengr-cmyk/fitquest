const C = 110, R = 84;
const point = (minutes: number, r: number) => {
  const a = (minutes / 1440) * 2 * Math.PI;
  return [C + r * Math.sin(a), C - r * Math.cos(a)].map((n) => Math.round(n * 10) / 10).join(" ");
};
const at = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

/** A 24-hour dial with midnight on top. The night runs from a moon to a sun. */
export function NightDial({ bed, wake, minutes, label, className = "" }: { bed: string; wake: string; minutes: number; label: string; className?: string }) {
  const from = at(bed), to = from + minutes, full = minutes >= 420;
  const arc = `M${point(from, R)}A${R} ${R} 0 ${minutes > 720 ? 1 : 0} 1 ${point(to, R)}`;
  const [moon, sun] = [point(from, R).split(" "), point(to, R).split(" ")];
  const [hours, rest] = label.split(" h");
  return (
    <svg viewBox="0 0 220 220" role="img" aria-label={`${label} of sleep`} className={className}>
      <circle cx={C} cy={C} r="106" fill="#070a1e" />
      <circle cx={C} cy={C} r="102" fill="#12295c" />
      <path d={`M8 ${C}A102 102 0 0 1 212 ${C}Z`} fill="#0b1738" />
      <circle cx={C} cy={C} r={R} fill="none" stroke="#070a1e" strokeWidth="24" />
      <circle cx={C} cy={C} r={R} fill="none" stroke="#21407c" strokeWidth="17" />
      {Array.from({ length: 24 }, (_, i) => <path key={i} d={`M${point(i * 60, 66)}L${point(i * 60, i % 6 ? 62 : 57)}`} stroke={i % 6 ? "#2a4c8f" : "#a9bfe3"} strokeWidth="2" />)}
      {minutes > 0 && (
        <>
          <path d={arc} fill="none" stroke="#070a1e" strokeWidth="23" strokeLinecap="round" />
          <path d={arc} fill="none" stroke={full ? "#8f6fe0" : "#5a6fc4"} strokeWidth="17" strokeLinecap="round" />
          <path d={`M${point(from, R + 4)}A${R + 4} ${R + 4} 0 ${minutes > 720 ? 1 : 0} 1 ${point(to, R + 4)}`} fill="none" stroke={full ? "#cbb8ff" : "#9fb0f0"} strokeWidth="4" strokeLinecap="round" />
          <g transform={`translate(${moon[0]} ${moon[1]})`} stroke="#070a1e" strokeWidth="3" strokeLinejoin="round">
            <circle r="16" fill="#1b2f78" /><path d="M5-9.5A10 10 0 1 0 9.5 5 8 8 0 0 1 5-9.5Z" fill="#e9fbff" strokeWidth="2" />
          </g>
          <g transform={`translate(${sun[0]} ${sun[1]})`} stroke="#070a1e" strokeWidth="3" strokeLinejoin="round">
            <circle r="16" fill="#b5651a" /><path d="M0-12 3-7 8.5-8.5 7-3 12 0 7 3 8.5 8.5 3 7 0 12-3 7-8.5 8.5-7 3-12 0-7-3-8.5-8.5-3-7Z" fill="#ffc348" strokeWidth="1.5" />
          </g>
        </>
      )}
      <path d="M78 74 80 79 85 81 80 83 78 88 76 83 71 81 76 79ZM138 70 139.5 74 143 75.5 139.5 77 138 81 136.5 77 133 75.5 136.5 74Z" fill="#8fdcff" />
      <text x={C} y="121" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="700" fontSize="34" fill="#fff">{rest === undefined ? label : `${hours} h`}</text>
      {rest && <text x={C} y="143" textAnchor="middle" fontFamily="var(--font-display)" fontWeight="600" fontSize="17" fill="#a9bfe3">{rest.trim()}</text>}
    </svg>
  );
}
