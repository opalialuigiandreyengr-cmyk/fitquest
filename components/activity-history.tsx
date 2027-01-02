"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ACTIVITIES, kindOf, kmText, minutesOf, pastActs, recordsOf } from "@/lib/activity";
import { canSave } from "@/lib/changes";
import { today } from "@/lib/date";
import { weekGrid } from "@/lib/feats";
import type { Hero } from "@/lib/hero";
import { keep } from "@/lib/outbox";
import { ActivityCard } from "./activity-card";
import { Icon } from "./icons";
import { ErrorText, Panel, PanelTitle, Skeleton } from "./ui";
import { useActivities } from "./use-activities";

const write = (day: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-PH", { ...options, timeZone: "UTC" }).format(Date.parse(day));
const WEEKS = 8;

/** Minutes of each of the last weeks, this one last. */
function Weeks({ weeks }: { weeks: { start: string; minutes: number }[] }) {
  const most = Math.max(60, ...weeks.map((w) => w.minutes)), H = 96;
  return (
    <svg viewBox="0 0 320 140" role="img" className="w-full" aria-label={`Minutes each week. ${weeks.map((w) => `Week of ${write(w.start, { month: "long", day: "numeric" })}: ${w.minutes}`).join(". ")}.`}>
      {weeks.map((w, i) => {
        const x = 8 + i * 39, h = (w.minutes / most) * H, r = Math.min(4, h), y = 20 + H - h;
        return (
          <g key={w.start}>
            {h > 0 && <path d={`M${x} ${20 + H}V${y + r}q0 ${-r} ${r} ${-r}h${30 - 2 * r}q${r} 0 ${r} ${r}V${20 + H}Z`} fill="var(--x2f93d6)" />}
            {w.minutes > 0 && <text x={x + 15} y={y - 5} textAnchor="middle" className="fill-ice text-[13px] font-semibold tabular-nums">{w.minutes}</text>}
            {(i % 2 === 1) && <text x={x + 15} y="134" textAnchor="middle" className="fill-mist text-[13px]">{i === WEEKS - 1 ? "Now" : write(w.start, { month: "short", day: "numeric" })}</text>}
          </g>
        );
      })}
      <path d={`M4 ${20 + H}H316`} className="stroke-line" strokeWidth="1.500" />
    </svg>
  );
}

/** Every exercise outside the quests: this week, records, and the whole list. */
export function ActivityHistory({ uid, hero }: { uid: string; hero: Hero }) {
  const { days, failed } = useActivities(uid, hero);
  const [shown, setShown] = useState(10);
  const [error, setError] = useState("");
  const now = today();
  const past = useMemo(() => pastActs(days ?? {}), [days]);
  // Going for speed isn't good advice for everyone.
  const records = useMemo(() => recordsOf(past, hero.profile.healthFlags.length > 0), [past, hero]);
  if (!days) return <Panel>{failed ? <p role="status" className="text-mist">Your exercise couldn&apos;t be loaded. Check your connection and reopen the app.</p> : <Skeleton label="Loading your exercise" />}</Panel>;
  if (!past.length) {
    return (
      <Panel className="space-y-4">
        <p>Walks, runs, rides, sports and everything else outside your quests will show here.</p>
        <Link href="/log/record" transitionTypes={["push"]} className="btn btn-primary w-full"><Icon name="route" className="size-5" />Record with GPS</Link>
        <Link href="/log/exercise" transitionTypes={["push"]} className="btn w-full"><Icon name="add" className="size-5" />Add exercise</Link>
      </Panel>
    );
  }
  const weeks = weekGrid(now, WEEKS).map((w) => ({ start: w[0], minutes: w.reduce((n, d) => n + minutesOf(days[d]?.acts), 0) }));
  const week = past.filter((p) => p.day >= weeks.at(-1)!.start && p.day <= now);
  const km = Math.round(week.reduce((n, p) => n + (p.act.km ?? 0), 0) * 10) / 10;
  const badge = (id: string) => records.flatMap((r) => (r.count > 1 ? r.best.filter((b) => b.id === id).map((b) => (b.label === "Farthest" ? `Farthest ${ACTIVITIES[r.type].label.toLowerCase()}` : b.label)) : []))[0];

  return (
    <>
      <Panel lit className="space-y-4">
        <PanelTitle icon="calendar">This week</PanelTitle>
        <dl className="grid grid-cols-3 gap-2 text-center">
          {[["Times", week.length], ["Minutes", minutesOf(week.map((p) => p.act))], ["Km", km]].map(([label, value]) => (
            <div key={label} className="readout flex flex-col-reverse justify-end px-1!"><dt className="text-base text-mist">{label}</dt><dd className="font-display text-2xl font-bold tabular-nums">{value}</dd></div>
          ))}
        </dl>
        <h3 className="font-medium">Minutes each week</h3>
        <Weeks weeks={weeks} />
      </Panel>

      {records.length > 0 && (
        <Panel className="space-y-4">
          <PanelTitle icon="record">Records</PanelTitle>
          {records.map((r) => (
            <section key={r.type}>
              <h3 className="mb-2 flex items-center gap-2 font-medium"><Icon name={kindOf(r.type).icon} className="size-5 text-glow" /><span className="flex-1">{ACTIVITIES[r.type].label}</span><span className="text-base font-normal text-mist">{kmText(r.km)} in all</span></h3>
              <ul className="space-y-2">
                {r.best.map((b) => <li key={b.label} className="record"><span className="min-w-0 flex-1"><span className="block">{b.label}</span><span className="block text-base text-mist">{write(b.day, { month: "short", day: "numeric", year: "numeric" })}</span></span><span className="font-display text-2xl font-bold text-gold tabular-nums">{b.value}</span></li>)}
              </ul>
            </section>
          ))}
        </Panel>
      )}

      <Panel className="space-y-4">
        <PanelTitle icon="run">All exercise</PanelTitle>
        <ul aria-label="All exercise" className="space-y-2">
          {past.slice(0, shown).map(({ day, act }) => (
            <li key={act.id}><ActivityCard act={act} when={day === now ? "today" : write(day, { weekday: "short", month: "short", day: "numeric" })} record={badge(act.id)}
              onRemove={canSave(day, now, true) ? () => keep({ kind: "activity", day, data: { remove: act.id } }).catch((e: Error) => setError(e.message)) : undefined} /></li>
          ))}
        </ul>
        <ErrorText>{error}</ErrorText>
        {past.length > shown && <button type="button" className="btn w-full" onClick={() => setShown(shown + 20)}>Show more</button>}
      </Panel>
    </>
  );
}
