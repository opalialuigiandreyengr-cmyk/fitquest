"use client";

import { useState } from "react";
import type { ReportDay } from "@/lib/report";

const W = 336, H = 168, LEFT = 46, TOP = 12, BOTTOM = 28;
const weekday = (day: string, style: "short" | "long") => new Intl.DateTimeFormat("en-PH", { weekday: style, timeZone: "UTC" }).format(Date.parse(day));

/** One column a day against a goal line. Tap a day, or use the arrow keys, to read it. */
export function WeekBars({ days, name, value, show, tick, goal, color, step }: {
  days: ReportDay[]; name: string; value: (d: ReportDay) => number; show: (n: number) => string; tick: (n: number) => string; goal: number; color: string; step: number;
}) {
  const live = days.flatMap((d, i) => (d.when === "past" || d.when === "today" ? [i] : []));
  const [picked, setPicked] = useState<number>();
  const at = picked !== undefined && live.includes(picked) ? picked : live.findLast((i) => value(days[i])) ?? live.at(-1) ?? 0;

  const most = Math.max(goal, ...days.map(value)) * 1.1;
  const gap = [1, 2, 4, 8].map((n) => n * step).find((s) => most / s <= 4) ?? step * 16;
  const max = Math.ceil(most / gap) * gap;
  const slot = (W - LEFT) / 7;
  const y = (n: number) => TOP + (1 - n / max) * (H - TOP - BOTTOM);
  const x = (i: number) => LEFT + slot * (i + 0.5);
  const words = (d: ReportDay) => (value(d) ? show(value(d)) : "Nothing logged");

  function pick(e: React.PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const i = Math.floor((((e.clientX - box.left) / box.width) * W - LEFT) / slot);
    if (live.includes(i)) setPicked(i);
  }
  function keys(e: React.KeyboardEvent) {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!move) return;
    e.preventDefault();
    if (live.includes(at + move)) setPicked(at + move);
  }

  return (
    <div>
      <p role="status" className="mb-1 flex flex-wrap items-baseline justify-between gap-x-4">
        <span className="text-mist">{weekday(days[at].day, "long")}</span>
        <span className="font-display text-xl font-semibold">{words(days[at])}</span>
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" tabIndex={0} className="w-full touch-pan-y" onPointerDown={pick} onPointerMove={pick} onKeyDown={keys}
        aria-label={`${name}. ${live.map((i) => `${weekday(days[i].day, "long")}: ${words(days[i])}`).join(". ")}. Goal: ${show(goal)}.`}>
        {Array.from({ length: Math.round(max / gap) + 1 }, (_, i) => i * gap).map((n) => (
          <g key={n}>
            <path d={`M${LEFT} ${y(n)}H${W}`} className="stroke-line" strokeOpacity=".6" />
            <text x={LEFT - 8} y={y(n) + 4} textAnchor="end" className="fill-mist text-[13px] tabular-nums">{tick(n)}</text>
          </g>
        ))}
        {days.map((d, i) => {
          const n = value(d), top = y(n), base = y(0), r = Math.min(4, base - top);
          return (
            <g key={d.day}>
              {n > 0 && <path d={`M${x(i) - 11} ${base}V${top + r}q0 ${-r} ${r} ${-r}H${x(i) + 11 - r}q${r} 0 ${r} ${r}V${base}Z`} fill={color} stroke={i === at ? "var(--xeffaff)" : "none"} strokeWidth="2" />}
              <text x={x(i)} y={H - 7} textAnchor="middle" className={`text-[13px] ${i === at ? "fill-ice font-semibold" : "fill-mist"}`} opacity={live.includes(i) ? 1 : 0.5}>{weekday(d.day, "short")}</text>
            </g>
          );
        })}
        <path d={`M${LEFT} ${y(goal)}H${W}`} stroke="var(--xa9bfe3)" strokeWidth="1.5" strokeDasharray="6 4" />
      </svg>
      <p className="text-base text-mist">Dashed line: your goal, {show(goal)}.</p>
    </div>
  );
}
