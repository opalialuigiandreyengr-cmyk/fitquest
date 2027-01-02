import { STATS, type Stat } from "@/lib/game";
import { Icon } from "./icons";

const KEYS = Object.keys(STATS) as Stat[];
const CX = 160;
const CY = 142;
const R = 86;
const point = (i: number, r: number) => {
  const a = (i / KEYS.length) * 2 * Math.PI - Math.PI / 2;
  return [CX + r * Math.cos(a), CY + r * Math.sin(a)];
};
const ring = (r: (i: number) => number) => KEYS.map((_, i) => point(i, r(i)).join(",")).join(" ");

export function StatRadar({ stats }: { stats: Record<Stat, number> }) {
  // The outer ring grows with the hero so the shape always has room.
  const max = Math.max(12, Math.ceil((Math.max(...Object.values(stats)) * 1.2) / 4) * 4);
  const size = (i: number) => (R * stats[KEYS[i]]) / max;
  const summary = KEYS.map((k) => `${STATS[k]} ${stats[k]}`).join(", ");
  return (
    <svg viewBox="0 0 320 292" role="img" aria-label={summary} className="mx-auto w-full max-w-md">
      <defs>
        <radialGradient id="radar-fill" gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r={R}>
          <stop stopColor="var(--x4cc3ff)" stopOpacity=".15" /><stop offset="1" stopColor="var(--x4cc3ff)" stopOpacity=".7" />
        </radialGradient>
      </defs>
      <polygon points={ring(() => R)} fill="var(--x0b1b32)" />
      {[0.25, 0.5, 0.75].map((f) => <polygon key={f} points={ring(() => R * f)} className="fill-none stroke-line" />)}
      <polygon points={ring(() => R)} fill="none" stroke="var(--x3b73a8)" strokeWidth="1.5" />
      {KEYS.map((k, i) => {
        const [x, y] = point(i, R);
        return <path key={k} d={`M${CX} ${CY}L${x} ${y}`} className="stroke-line" />;
      })}
      <polygon points={ring(size)} fill="url(#radar-fill)" stroke="var(--x4cc3ff)" strokeWidth="2" strokeLinejoin="round" />
      {KEYS.map((k, i) => {
        const [x, y] = point(i, size(i));
        return <path key={k} d={`M${x} ${y - 5}l5 5-5 5-5-5Z`} fill="var(--xeffaff)" stroke="var(--x0a5f9c)" />;
      })}
      {KEYS.map((k, i) => {
        const [x, y] = point(i, i === 0 ? 112 : i === 1 || i === 4 ? 122 : 116);
        return (
          <g key={k} transform={`translate(${x} ${y})`}>
            <svg x="-25" y="-15" width="21" height="21" className="text-glow"><Icon name={k} className="" /></svg>
            <text x="2" y="3" className="fill-ice font-display text-[20px] font-semibold">{stats[k]}</text>
            <text y="19" textAnchor="middle" className="fill-mist font-display text-[13px]">{STATS[k]}</text>
          </g>
        );
      })}
    </svg>
  );
}
