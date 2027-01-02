"use client";

import { useState } from "react";
import { minutesOf, nameOf, summaryOf } from "@/lib/activity";
import { showsBmi } from "@/lib/body";
import { hasEntries, levelOf, monthGrid, monthOf } from "@/lib/calendar";
import { today } from "@/lib/date";
import { setsText } from "@/lib/feats";
import type { Hero } from "@/lib/hero";
import { totalsOf } from "@/lib/meals";
import type { QuestDay } from "@/lib/quests";
import { moodLabel } from "@/lib/mood";
import { sleepText } from "@/lib/sleep";
import { MINIMUM } from "@/lib/streak";
import { totalMl } from "@/lib/water";
import { guardianOn, MONSTERS, moveOf, MOVES, type MoveId } from "@/lib/workout";
import { guardianPicture } from "./art/monsters";
import { MoodWisp } from "./art/mood-wisp";
import { Icon, type IconName } from "./icons";
import { Panel, PanelTitle, Skeleton } from "./ui";
import { useDays } from "./use-days";
import { useWeights } from "./use-weights";

const number = new Intl.NumberFormat("en-PH");
const write = (day: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-PH", { ...options, timeZone: "UTC" }).format(Date.parse(day));
const LEVELS = ["No quests", "A start", "Three or more", "All clear"];

export function CalendarHistory({ uid, hero }: { uid: string; hero: Hero }) {
  const now = today();
  const [back, setBack] = useState(0);
  const [picked, setPicked] = useState(now);
  const month = monthOf(now, back);
  const { blanks, days } = monthGrid(month);
  const { days: saved, failed } = useDays(uid, days[0], days.at(-1)!);
  const open = days.filter((d) => d >= hero.startedOn && d <= now);
  // A month opens on its last day with something in it.
  const shown = open.includes(picked) ? picked : open.findLast((d) => hasEntries(saved?.[d])) ?? open.at(-1);
  const gates = saved ? Object.values(saved).filter((d) => d.workout).length : 0;
  const clear = saved ? Object.values(saved).filter((d) => levelOf(d) === 3).length : 0;

  return (
    <>
      <nav aria-label="Choose a month" className="flex items-center gap-3">
        <button type="button" className="sheet-nav" aria-label="Month before" disabled={month <= monthOf(hero.startedOn)} onClick={() => setBack(back + 1)}><Icon name="back" /></button>
        <p role="status" className="min-w-0 flex-1 text-center font-display text-xl font-semibold">{write(days[0], { month: "long", year: "numeric" })}</p>
        <button type="button" className="sheet-nav" aria-label="Month after" disabled={!back} onClick={() => setBack(back - 1)}><Icon name="next" /></button>
      </nav>

      <Panel lit className="space-y-3 p-4!">
        <div className="month">
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <span key={i} aria-hidden className="text-center text-mist">{d}</span>)}
          {days.map((d, i) => {
            const data = saved?.[d], level = levelOf(data);
            return (
              <button key={d} type="button" className="month-day" style={i ? undefined : { gridColumnStart: blanks + 1 }} data-level={level} data-today={d === now || undefined}
                disabled={!open.includes(d)} aria-pressed={d === shown}
                aria-label={`${write(d, { weekday: "long", month: "long", day: "numeric" })}, ${data?.done.length ?? 0} ${data?.done.length === 1 ? "quest" : "quests"} cleared${data?.workout ? ", gate cleared" : ""}`}
                onClick={() => setPicked(d)}>
                <span>{i + 1}</span>
                {data?.workout && <Icon name="train" className="size-4" />}
              </button>
            );
          })}
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-base text-mist">
          {LEVELS.map((label, i) => <li key={label} className="flex items-center gap-2"><i className="month-key" data-level={i} />{label}</li>)}
          <li className="flex items-center gap-2"><Icon name="train" className="size-5" />Gate</li>
        </ul>
        {saved && (gates > 0 || clear > 0) && <p>{gates} {gates === 1 ? "gate" : "gates"} and {clear} all-clear {clear === 1 ? "day" : "days"} this month.</p>}
      </Panel>

      {shown && (saved
        ? <DayDetail key={shown} uid={uid} hero={hero} day={shown} isToday={shown === now} data={saved[shown]} />
        : <Panel>{failed ? <p role="status" className="text-mist">This month couldn&apos;t be loaded. Check your connection and reopen the app.</p> : <Skeleton label="Loading the month" />}</Panel>)}
    </>
  );
}

const Part = ({ icon, title, aside, children }: { icon: IconName; title: string; aside?: string; children?: React.ReactNode }) => (
  <section className="border-t-2 border-line pt-3">
    <div className="flex items-center gap-2">
      <Icon name={icon} className="size-5 text-glow" />
      <h3 className="flex-1 font-medium">{title}</h3>
      {aside && <span className="text-right font-display font-semibold">{aside}</span>}
    </div>
    {children}
  </section>
);

/** Everything saved on one day, to read only. */
function DayDetail({ uid, hero, day, isToday, data }: { uid: string; hero: Hero; day: string; isToday: boolean; data: QuestDay | undefined }) {
  const { entries } = useWeights(uid);
  // Counting calories or kilos can do harm with some health flags, so they are left out.
  const numbers = showsBmi(hero.profile);
  const kg = numbers ? entries?.find((e) => e.day === day)?.kg : undefined;
  const food = totalsOf(data?.meals), ml = totalMl(data?.drinks);
  const used = hasEntries(data);
  const guardian = guardianOn(day, !!data?.quests.some((q) => q.id === "recover"));

  return (
    <Panel className="space-y-4">
      <PanelTitle icon="quest" aside={isToday ? <span className="text-mist">Today</span> : undefined}>{write(day, { weekday: "long", month: "short", day: "numeric" })}</PanelTitle>
      {!used && kg === undefined && <p className="text-mist">{isToday ? "Nothing yet today. What you log will show here." : "Nothing was logged this day."}</p>}

      {used && (
        <section>
          <p className="mb-2 font-medium">{data!.done.length} of {data!.quests.length} quests cleared</p>
          <ul className="space-y-1.5">
            {data!.quests.map((q) => {
              const done = data!.done.includes(q.id);
              return (
                <li key={q.id} className={`flex items-center gap-2.5 ${done ? "" : "text-mist"}`}>
                  <span className="month-tick" data-done={done || undefined}>{done && <Icon name="check" className="size-4" />}</span>
                  {q.title}<span className="sr-only">{done ? ", cleared" : ", not cleared"}</span>
                </li>
              );
            })}
            {data!.minimum && <li className="flex items-center gap-2.5"><span className="month-tick" data-done><Icon name="check" className="size-4" /></span>{MINIMUM.title}<span className="sr-only">, cleared</span></li>}
          </ul>
        </section>
      )}

      {data?.workout && (
        <Part icon="train" title={`Beat ${MONSTERS[guardian].name}`} aside={`${data.workout.minutes} min`}>
          <div className="mt-2 flex gap-3">
            <img src={guardianPicture(guardian)} alt="" draggable={false} className="size-20 shrink-0 self-start object-contain" />
            <ul className="min-w-0 flex-1">
              {data.workout.moves.filter((m) => m.id in MOVES).map((m, i) => (
                <li key={i} className="py-1 leading-snug">{moveOf(m.id as MoveId).name}<span className="block text-base text-mist">{setsText(m.id as MoveId, m.sets, m.kg)}</span></li>
              ))}
            </ul>
          </div>
        </Part>
      )}

      {!!data?.acts?.length && (
        <Part icon="run" title="Other exercise" aside={`${minutesOf(data.acts)} min`}>
          <ul className="mt-1">{data.acts.map((a) => <li key={a.id} className="py-1 leading-snug break-words">{nameOf(a)}<span className="block text-base text-mist">{summaryOf(a)}</span></li>)}</ul>
        </Part>
      )}

      {!!data?.meals?.length && (
        <Part icon="food" title="Meals" aside={`${numbers ? `${number.format(food.kcal)} kcal, ` : ""}${number.format(food.proteinG)} g protein`}>
          <ul className="mt-1 divide-y divide-line">
            {data.meals.map((m) => (
              <li key={m.id} className="flex items-baseline gap-3 py-1.5">
                <span className="min-w-0 flex-1 break-words">{m.name}{m.qty !== 1 && <span className="text-mist"> × {m.qty}</span>}</span>
                <span className="shrink-0 text-base text-mist tabular-nums">{numbers ? `${number.format(m.kcal)} kcal` : `${number.format(m.proteinG)} g`}</span>
              </li>
            ))}
          </ul>
        </Part>
      )}
      {ml > 0 && <Part icon="water" title="Water" aside={`${number.format(ml / 1000)} L`} />}
      {data?.sleep && <Part icon="sleep" title="Sleep, the night before" aside={sleepText(data.sleep.minutes)} />}
      {data?.mood && (
        <Part icon="mood" title="Mood" aside={moodLabel(data.mood.level)}>
          <div className="mt-2 flex items-center gap-3"><MoodWisp level={data.mood.level} className="w-14 shrink-0" />{data.mood.note && <p className="min-w-0 break-words whitespace-pre-line">{data.mood.note}</p>}</div>
        </Part>
      )}
      {kg !== undefined && <Part icon="scale" title="Weight" aside={`${kg} kg`} />}
    </Panel>
  );
}
