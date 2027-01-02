"use client";

import { useState } from "react";
import { dayNumber, losingTooFast, roundKg, trendOf, type WeighIn } from "@/lib/weight";
import { useGame } from "./game";
import { Icon } from "./icons";
import { Panel, PanelTitle, Skeleton } from "./ui";
import { useWeights } from "./use-weights";

const RANGES = { "30": "30 days", "90": "90 days", "366": "1 year" };
const W = 360;
const H = 220;
const LEFT = 40;
const RIGHT = 14;
const TOP = 14;
const BOTTOM = 30;

const dateLabel = (day: string | number) =>
  new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric", timeZone: "UTC" }).format(
    typeof day === "number" ? day * 86_400_000 : Date.parse(`${day}T00:00:00Z`),
  );

export function WeightChart() {
  const { uid, day, hero } = useGame();
  const { entries, failed } = useWeights(uid);
  const [range, setRange] = useState("30");

  const shown = (entries ?? []).filter((e) => dayNumber(day) - dayNumber(e.day) < Number(range));
  // The average uses every weigh-in, so its first visible point isn't skewed by the range.
  const from = shown[0]?.day;
  const trend = trendOf(entries ?? []).filter((e) => from && e.day >= from);

  return (
    <Panel className="space-y-4">
      <PanelTitle icon="scale">Weight trend</PanelTitle>

      {!entries ? (
        failed ? <p role="status" className="text-mist">Your weigh-ins couldn't be loaded. Reopen the app to try again.</p> : <Skeleton label="Loading your weigh-ins" />
      ) : (
        <>
          {entries.length > 1 && (
            <div role="group" aria-label="Time range" className="grid grid-cols-3 gap-2">
              {Object.entries(RANGES).map(([key, label]) => (
                <button key={key} type="button" className="range" aria-pressed={range === key} onClick={() => setRange(key)}>{label}</button>
              ))}
            </div>
          )}

          {shown.length > 1 ? (
            <Plot key={range} entries={shown} trend={trend} goal={hero.profile.goalWeightKg} />
          ) : (
            <p className="text-mist">
              {entries.length > 1
                ? "There's only one weigh-in in this range. Try a longer one."
                : "Your first weigh-in is saved. The trend line starts with your second one, on another day."}
            </p>
          )}

          {losingTooFast(entries) && (
            <p className="flex gap-3">
              <Icon name="warning" className="size-6 text-gold" />
              You're losing more than 1% of your weight a week. That's faster than recommended, so eat enough and talk to a doctor if it continues.
            </p>
          )}

          {entries.length > 0 && (
            <details>
              <summary className="flex min-h-11 cursor-pointer items-center text-glow underline underline-offset-4">All weigh-ins</summary>
              <div className="max-h-72 overflow-y-auto">
                <table className="w-full tabular-nums">
                  <thead className="text-left text-base text-mist"><tr><th className="py-1 font-medium">Date</th><th className="py-1 text-right font-medium">Weight</th></tr></thead>
                  <tbody>
                    {[...entries].reverse().map((e) => (
                      <tr key={e.day} className="border-t border-line">
                        <td className="py-2">{dateLabel(e.day)}, {e.day.slice(0, 4)}</td>
                        <td className="py-2 text-right">{e.kg} kg</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          )}
        </>
      )}
    </Panel>
  );
}

function Plot({ entries, trend, goal }: { entries: WeighIn[]; trend: WeighIn[]; goal: number }) {
  const [picked, setPicked] = useState(entries.length - 1);
  const active = Math.min(picked, entries.length - 1);

  const values = entries.map((e) => e.kg);
  let lo = Math.min(...values);
  let hi = Math.max(...values);
  const span = Math.max(2, hi - lo);
  // A far-away goal would flatten the line, so it joins the chart once it's close.
  const showGoal = goal > lo - span && goal < hi + span;
  if (showGoal) {
    lo = Math.min(lo, goal);
    hi = Math.max(hi, goal);
  }
  const step = [0.5, 1, 2, 5, 10, 20, 50].find((s) => (Math.max(2, hi - lo) * 1.2) / s <= 4) ?? 100;
  const min = Math.floor((lo - 0.2) / step) * step;
  const max = Math.max(min + 2 * step, Math.ceil((hi + 0.2) / step) * step);
  const ticks = Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => min + i * step);

  const first = dayNumber(entries[0].day);
  const last = dayNumber(entries[entries.length - 1].day);
  const x = (day: string) => LEFT + ((dayNumber(day) - first) / (last - first)) * (W - LEFT - RIGHT);
  const y = (kg: number) => TOP + ((max - kg) / (max - min)) * (H - TOP - BOTTOM);

  const line = trend.map((e, i) => `${i ? "L" : "M"}${x(e.day)} ${y(e.kg)}`).join("");
  const now = entries[active];
  const change = roundKg(trend[trend.length - 1].kg - trend[0].kg);

  function pick(e: React.PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const at = ((e.clientX - box.left) / box.width) * W;
    const distance = (i: number) => Math.abs(x(entries[i].day) - at);
    setPicked(entries.reduce((best, _, i) => (distance(i) < distance(best) ? i : best), 0));
  }
  function keys(e: React.KeyboardEvent) {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!move) return;
    e.preventDefault();
    setPicked(Math.min(entries.length - 1, Math.max(0, active + move)));
  }

  return (
    <figure>
      <p role="status" className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4">
        <span className="font-display text-2xl font-semibold tabular-nums">{now.kg} kg</span>
        <span className="text-mist">{dateLabel(now.day)}, average {roundKg(trend[active].kg)} kg</span>
      </p>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        tabIndex={0}
        aria-label={`Weight from ${dateLabel(entries[0].day)} to ${dateLabel(entries[entries.length - 1].day)}. The 7-day average ${change === 0 ? "held steady" : `went ${change < 0 ? "down" : "up"} ${Math.abs(change)} kg`}. Use the arrow keys to read each weigh-in.`}
        className="w-full cursor-crosshair touch-pan-y"
        onPointerDown={pick}
        onPointerMove={pick}
        onKeyDown={keys}
      >
        <defs><linearGradient id="weight-fill" x1="0" y1="0" x2="0" y2="1"><stop stopColor="var(--x2f93d6)" stopOpacity=".22" /><stop offset="1" stopColor="var(--x2f93d6)" stopOpacity="0" /></linearGradient></defs>
        {ticks.map((t) => (
          <g key={t}>
            <path d={`M${LEFT} ${y(t)}H${W - RIGHT}`} className="stroke-line" strokeOpacity=".6" />
            <text x={LEFT - 8} y={y(t) + 4} textAnchor="end" className="fill-mist text-[13px] tabular-nums">{roundKg(t)}</text>
          </g>
        ))}
        {[first, last].map((d, i) => (
          <text key={i} x={i ? W - RIGHT : LEFT} y={H - 8} textAnchor={i ? "end" : "start"} className="fill-mist text-[13px]">{dateLabel(d)}</text>
        ))}
        {showGoal && (
          <>
            <path d={`M${LEFT} ${y(goal)}H${W - RIGHT}`} stroke="#c08a2a" strokeWidth="1.5" strokeDasharray="6 4" />
            <text x={LEFT + 6} y={y(goal) - 6} className="fill-ice text-[13px]">Goal {goal} kg</text>
          </>
        )}
        <path d={`${line}V${H - BOTTOM}H${LEFT}Z`} fill="url(#weight-fill)" />
        <path d={`M${x(now.day)} ${TOP}V${H - BOTTOM}`} stroke="var(--x9db6cf)" strokeOpacity=".6" />
        <path d={line} fill="none" stroke="var(--x2f93d6)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {entries.length <= 45 && entries.map((e) => <circle key={e.day} cx={x(e.day)} cy={y(e.kg)} r="2.5" fill="var(--x9db6cf)" />)}
        <circle cx={x(now.day)} cy={y(now.kg)} r="5" fill="var(--xeffaff)" stroke="var(--x0a1628)" strokeWidth="2" />
      </svg>
      <figcaption className="mt-1 text-base text-mist">
        The line is your 7-day average{entries.length <= 45 ? ", and the dots are single weigh-ins" : ""}. Daily ups and downs are normal.
        {!showGoal && ` Your ${goal} kg goal will show here as you get closer.`}
      </figcaption>
    </figure>
  );
}
