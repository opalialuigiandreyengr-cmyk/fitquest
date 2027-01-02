"use client";

import { useState } from "react";
import { formatDay } from "@/lib/date";
import { dayNumber } from "@/lib/weight";

const W = 336, H = 180, LEFT = 44, RIGHT = 12, TOP = 14, BOTTOM = 28;

/** One size over time. Tap near a point, or use the arrow keys, to read it. */
export function SizeChart({ name, series, aim }: { name: string; series: { day: string; cm: number }[]; aim?: number }) {
  const [picked, setPicked] = useState<number>();
  const at = Math.min(picked ?? series.length - 1, series.length - 1);
  const sizes = series.map((s) => s.cm);
  let lo = Math.min(...sizes), hi = Math.max(...sizes);
  // A far-away aim would flatten the line, so it joins once it is close.
  const showAim = aim !== undefined && aim > lo - 12 && aim < hi + 12;
  if (showAim) [lo, hi] = [Math.min(lo, aim), Math.max(hi, aim)];
  const gap = [1, 2, 5, 10, 20, 50].find((s) => Math.max(3, hi - lo) / s <= 3) ?? 100;
  const min = Math.floor((lo - 0.3) / gap) * gap, max = Math.ceil((hi + 0.3) / gap) * gap;
  const first = dayNumber(series[0].day), span = dayNumber(series.at(-1)!.day) - first;
  const x = (day: string) => LEFT + ((dayNumber(day) - first) / span) * (W - LEFT - RIGHT);
  const y = (cm: number) => TOP + ((max - cm) / (max - min)) * (H - TOP - BOTTOM);
  const now = series[at];

  function pick(e: React.PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    const far = (i: number) => Math.abs(x(series[i].day) - px);
    setPicked(series.reduce((best, _, i) => (far(i) < far(best) ? i : best), 0));
  }
  function keys(e: React.KeyboardEvent) {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!move) return;
    e.preventDefault();
    setPicked(Math.min(series.length - 1, Math.max(0, at + move)));
  }

  return (
    <div>
      <p role="status" className="mb-1 flex flex-wrap items-baseline justify-between gap-x-4">
        <span className="text-mist">{formatDay(now.day)}, {now.day.slice(0, 4)}</span>
        <span className="font-display text-xl font-semibold">{now.cm} cm</span>
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" tabIndex={0} className="w-full touch-pan-y" onPointerDown={pick} onPointerMove={pick} onKeyDown={keys}
        aria-label={`${name} from ${formatDay(series[0].day)} to ${formatDay(series.at(-1)!.day)}: ${series[0].cm} cm to ${series.at(-1)!.cm} cm.`}>
        {Array.from({ length: Math.round((max - min) / gap) + 1 }, (_, i) => min + i * gap).map((n) => (
          <g key={n}>
            <path d={`M${LEFT} ${y(n)}H${W - RIGHT}`} className="stroke-line" strokeOpacity=".6" />
            <text x={LEFT - 8} y={y(n) + 4} textAnchor="end" className="fill-mist text-[13px] tabular-nums">{n}</text>
          </g>
        ))}
        <text x={LEFT} y={H - 6} className="fill-mist text-[13px]">{formatDay(series[0].day)}</text>
        <text x={W - RIGHT} y={H - 6} textAnchor="end" className="fill-mist text-[13px]">{formatDay(series.at(-1)!.day)}</text>
        {showAim && <path d={`M${LEFT} ${y(aim)}H${W - RIGHT}`} stroke="var(--xa9bfe3)" strokeWidth="1.5" strokeDasharray="6 4" />}
        <path d={series.map((s, i) => `${i ? "L" : "M"}${x(s.day)} ${y(s.cm)}`).join("")} fill="none" stroke="var(--x2f93d6)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {series.length <= 30 && series.map((s) => <circle key={s.day} cx={x(s.day)} cy={y(s.cm)} r="4" fill="var(--x2f93d6)" stroke="var(--x0f1f49)" strokeWidth="2" />)}
        <circle cx={x(now.day)} cy={y(now.cm)} r="6" fill="var(--xeffaff)" stroke="var(--x0a1628)" strokeWidth="2" />
      </svg>
      {showAim && <p className="text-base text-mist">Dashed line: {aim} cm, just under half your height.</p>}
    </div>
  );
}
