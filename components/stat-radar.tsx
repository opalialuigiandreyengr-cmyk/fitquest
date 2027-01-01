import { STATS, type Stat } from "@/lib/game";

const KEYS = Object.keys(STATS) as Stat[];
const point = (i: number, r: number) => {
  const a = (i / KEYS.length) * 2 * Math.PI - Math.PI / 2;
  return [150 + r * Math.cos(a), 135 + r * Math.sin(a)];
};
const ring = (r: (i: number) => number) => KEYS.map((_, i) => point(i, r(i)).join(",")).join(" ");

export function StatRadar({ stats }: { stats: Record<Stat, number> }) {
  // The outer ring grows with the hero so the shape always has room.
  const max = Math.max(15, Math.ceil((Math.max(...Object.values(stats)) * 1.2) / 5) * 5);
  const summary = KEYS.map((k) => `${STATS[k]} ${stats[k]}`).join(", ");
  return (
    <svg viewBox="0 0 300 265" role="img" aria-label={summary} className="mx-auto w-full max-w-sm">
      {[1 / 3, 2 / 3, 1].map((f) => (
        <polygon key={f} points={ring(() => 88 * f)} className="fill-none stroke-line" />
      ))}
      <polygon points={ring((i) => (88 * stats[KEYS[i]]) / max)} className="fill-glow/25 stroke-glow" strokeWidth="2" strokeLinejoin="round" />
      {KEYS.map((k, i) => {
        // Side labels sit further out so they clear the outline.
        const [x, y] = point(i, i === 1 || i === 4 ? 124 : 112);
        return (
          <text key={k} x={x} y={y} textAnchor="middle" className="font-display">
            <tspan x={x} className="fill-ice text-[19px] font-semibold">{stats[k]}</tspan>
            <tspan x={x} dy="16" className="fill-mist text-[13px]">{STATS[k]}</tspan>
          </text>
        );
      })}
    </svg>
  );
}
