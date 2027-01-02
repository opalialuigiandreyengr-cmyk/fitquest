"use client";

import { useState } from "react";
import { showsBmi } from "@/lib/body";
import { formatDay, today } from "@/lib/date";
import { weekGrid, weekStart } from "@/lib/feats";
import type { Hero } from "@/lib/hero";
import { isHeavyWeek, moodLabel, moodPatterns } from "@/lib/mood";
import { HABITS, reportOf, scoreTitle, weightIn, type Report } from "@/lib/report";
import { SLEEP_GOAL, sleepText } from "@/lib/sleep";
import { streakNow, streakOn } from "@/lib/streak";
import { tipFacts } from "@/lib/tips";
import { MoodWisp } from "./art/mood-wisp";
import { WeekCrest } from "./art/week-crest";
import { Icon } from "./icons";
import { Panel, PanelTitle, Skeleton } from "./ui";
import { useDays } from "./use-days";
import { useWeights } from "./use-weights";
import { WeekBars } from "./week-bars";
import { WeekTips } from "./week-tips";

/** Mood is compared over more weeks than one, because a few days prove nothing. */
const MOOD_WEEKS = 6;
const number = new Intl.NumberFormat("en-PH");
const plural = (n: number, one: string, many = `${one}s`) => `${number.format(n)} ${n === 1 ? one : many}`;
const litres = (ml: number) => `${number.format(ml / 1000)} L`;
const PATTERN = { sleep: "After 7 hours of sleep", train: "On days you trained" };
const score = (n: number) => number.format(Math.round(n * 10) / 10);
const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** How a number moved since the week before, like "2 more than the week before". */
function Change({ now, before, show }: { now: number | null; before: number | null; show: (n: number) => string }) {
  if (now === null || before === null) return null;
  const by = now - before;
  return <p className="text-base leading-snug text-mist">{by ? `${show(Math.abs(by))} ${by > 0 ? "more" : "less"} than the week before` : "Same as the week before"}</p>;
}

export function WeeklyReport({ uid, hero }: { uid: string; hero: Hero }) {
  const day = today();
  const first = weekStart(hero.startedOn);
  // On Monday the week that just ended is the one worth reading.
  const [back, setBack] = useState(() => (weekStart(day) === day && first < day ? 1 : 0));
  const [lastWeek, week] = [weekGrid(day, back + 2)[0], weekGrid(day, back + 2)[1]];
  const { days, failed } = useDays(uid, weekStart(day, back + MOOD_WEEKS - 1), week[6]);
  const name = back === 0 ? "This week" : back === 1 ? "Last week" : `${back} weeks ago`;

  return (
    <>
      <nav aria-label="Choose a week" className="flex items-center gap-3">
        <button type="button" className="sheet-nav" aria-label="Week before" disabled={week[0] <= first} onClick={() => setBack(back + 1)}><Icon name="back" /></button>
        <p role="status" className="min-w-0 flex-1 text-center">
          <span className="block font-display text-xl leading-tight font-semibold">{name}</span>
          <span className="block text-base text-mist">{formatDay(week[0])} to {formatDay(week[6])}</span>
        </p>
        <button type="button" className="sheet-nav" aria-label="Week after" disabled={!back} onClick={() => setBack(back - 1)}><Icon name="next" /></button>
      </nav>

      {days ? <Body key={week[0]} uid={uid} hero={hero} day={day} back={back} report={reportOf(hero, day, back, days)}
        // Only whole weeks are compared.
        patterns={moodPatterns(Object.values(days))} before={back && lastWeek[0] >= hero.startedOn ? reportOf(hero, day, back + 1, days) : null} week={week} lastWeek={lastWeek} />
        : <Panel>{failed ? <p role="status" className="text-mist">This week couldn't be loaded. Check your connection and reopen the app.</p> : <Skeleton label="Loading your week" />}</Panel>}
    </>
  );
}

function Body({ uid, hero, day, back, report: r, before, patterns, week, lastWeek }: { uid: string; hero: Hero; day: string; back: number; report: Report; before: Report | null; patterns: ReturnType<typeof moodPatterns>; week: string[]; lastWeek: string[] }) {
  const { entries } = useWeights(uid);
  if (r.empty) {
    return (
      <Panel lit className="space-y-2 text-center">
        <WeekCrest days={r.days.map(() => null)} score={null} className="mx-auto w-44" />
        <h2 className="font-display text-2xl font-semibold">{back ? "A quiet week" : "Your week starts here"}</h2>
        <p className="text-mist">{back ? "Nothing was logged. That's all right, every week is a new start." : "Clear a quest or log a meal, and your week will fill in."}</p>
      </Panel>
    );
  }

  // Counting calories or kilos can do harm with these, so the report leaves them out.
  const numbers = showsBmi(hero.profile);
  const weight = numbers && entries ? weightIn(entries, week, lastWeek) : null;
  const streak = streakNow(streakOn(hero.streak, day)).count;

  return (
    <>
      <Panel lit className="space-y-4">
        <div className="text-center">
          <WeekCrest days={r.days.map((d) => (d.when === "past" || (d.when === "today" && d.done.length) ? d.done.length / HABITS.length : null))} score={r.score} className="mx-auto w-52" />
          <h2 className="mt-2 font-display text-2xl leading-tight font-semibold">{r.score === null ? "Your week so far" : scoreTitle(r.score)}</h2>
          <p>{r.score === null ? "Clear a quest to get your first score." : `You cleared ${r.score}% of your daily quests${back ? "" : " so far"}.`}</p>
          <Change now={r.score} before={before?.score ?? null} show={(n) => plural(n, "point")} />
        </div>
        {r.best && (
          <dl className="space-y-2">
            <div className="readout"><dt className="text-base text-mist">Strongest habit</dt><dd className="font-medium">{r.best.label}, {r.best.hits} of {plural(r.best.of, "day")}</dd></div>
            {r.focus && <div className="readout border-l-gold!"><dt className="text-base text-mist">{back ? "Work on next" : "Work on this"}</dt><dd><span className="font-medium">{r.focus.label}, {r.focus.hits} of {plural(r.focus.of, "day")}.</span> {r.focus.tip}</dd></div>}
          </dl>
        )}
      </Panel>

      <WeekTips uid={uid} week={week[0]} back={back} facts={tipFacts(r, before, hero)} />

      <Panel className="space-y-3">
        <PanelTitle icon="quest">Daily quests</PanelTitle>
        <table className="week-grid">
          <thead><tr><td />{r.days.map((d, i) => <th key={d.day} scope="col" aria-label={WEEKDAYS[i]} className={d.day === day ? "text-ice" : ""}>{WEEKDAYS[i][0]}</th>)}</tr></thead>
          <tbody>
            {r.habits.map((h) => (
              <tr key={h.id}>
                <th scope="row"><span className="flex items-center gap-1.5"><Icon name={h.icon} className="size-5 shrink-0" />{h.label}</span></th>
                {r.days.map((d) => {
                  const done = d.done.includes(h.id);
                  const open = d.when === "ahead" || d.when === "off";
                  return <td key={d.day}><span className="week-cell" data-done={done || undefined} data-open={open || undefined} data-today={d.when === "today" || undefined}>{done && <Icon name="check" className="size-4" />}<span className="sr-only">{done ? "Cleared" : d.when === "ahead" ? "Not yet" : d.when === "off" ? "Before you started" : d.when === "today" ? "Open today" : "Missed"}</span></span></td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {!back && <p className="text-base text-mist">Today only counts once you clear something, so there's still time.</p>}
      </Panel>

      <div className="grid grid-cols-2 gap-3">
        <Panel className="space-y-1 p-4!">
          <h2 className="flex items-center gap-2 text-mist"><Icon name="train" className="size-5" />Workouts</h2>
          <p className="font-display text-3xl font-bold">{r.workouts}<span className="text-xl text-mist"> of {r.planned}</span></p>
          {r.minutes > 0 && <p className="text-base leading-snug">{plural(r.minutes, "minute")} in gates</p>}
          {r.active > 0 && <p className="text-base leading-snug">{plural(r.active, "minute")} of other exercise</p>}
          <Change now={r.workouts} before={before?.workouts ?? null} show={number.format} />
        </Panel>
        <Panel className="space-y-1 p-4!">
          <h2 className="flex items-center gap-2 text-mist"><Icon name="flame" className="size-5" />Streak days</h2>
          <p className="font-display text-3xl font-bold">{r.counted}<span className="text-xl text-mist"> of {r.liveDays}</span></p>
          {!back && streak > 0 && <p className="text-base leading-snug">{plural(streak, "day")} in a row now</p>}
          <Change now={r.counted} before={before?.counted ?? null} show={number.format} />
        </Panel>
      </div>

      <Panel className="space-y-3">
        <PanelTitle icon="food">Meals</PanelTitle>
        {r.food.days ? (
          <>
            <p>
              {numbers && <><strong className="font-display text-2xl font-semibold">{number.format(r.food.kcal!)} kcal</strong> a day on average, with </>}
              <strong className="font-semibold">{r.food.proteinG} g protein</strong>{numbers ? "." : ` a day on average. Your goal is ${r.food.proteinGoal} g.`}
            </p>
            {numbers && <Change now={r.food.kcal} before={before?.food.kcal ?? null} show={(n) => `${number.format(n)} kcal`} />}
            {numbers
              ? <WeekBars days={r.days} name="Calories a day" value={(d) => d.kcal} show={(n) => `${number.format(n)} kcal`} tick={number.format} goal={hero.targets.kcal} step={500} color="#c08a2a" />
              : <WeekBars days={r.days} name="Protein a day" value={(d) => d.proteinG} show={(n) => `${number.format(n)} g`} tick={number.format} goal={r.food.proteinGoal} step={25} color="#c08a2a" />}
            <p className="text-base text-mist">From {plural(r.food.days, "day")} with meals logged. A day with a missing meal looks lower than it was.</p>
          </>
        ) : <p className="text-mist">No meals logged this week.</p>}
      </Panel>

      <Panel className="space-y-3">
        <PanelTitle icon="water">Water</PanelTitle>
        {r.water.ml !== null ? (
          <>
            <p><strong className="font-display text-2xl font-semibold">{litres(r.water.ml)}</strong> a day on average, from {plural(r.water.days, "day")} with drinks logged.</p>
            <Change now={r.water.ml} before={before?.water.ml ?? null} show={litres} />
            <WeekBars days={r.days} name="Water a day" value={(d) => d.ml} show={litres} tick={(n) => number.format(n / 1000)} goal={r.water.goal} step={500} color="#2f93d6" />
          </>
        ) : <p className="text-mist">No drinks logged this week.</p>}
      </Panel>

      <Panel className="space-y-3">
        <PanelTitle icon="sleep">Sleep</PanelTitle>
        {r.sleep.minutes !== null ? (
          <>
            <p><strong className="font-display text-2xl font-semibold">{sleepText(r.sleep.minutes)}</strong> a night on average, from {plural(r.sleep.days, "night")} logged.</p>
            <Change now={r.sleep.minutes} before={before?.sleep.minutes ?? null} show={sleepText} />
            <WeekBars days={r.days} name="Sleep a night" value={(d) => d.slept} show={sleepText} tick={(n) => `${n / 60} h`} goal={SLEEP_GOAL} step={60} color="#8f6fe0" />
            <p className="text-base text-mist">Each bar is the night before that day.</p>
          </>
        ) : <p className="text-mist">No sleep logged this week.</p>}
      </Panel>

      <Panel className="space-y-3">
        <PanelTitle icon="mood">Mood</PanelTitle>
        {r.days.some((d) => d.mood) ? (
          <ol className="grid grid-cols-7 gap-1 text-center">
            {r.days.map((d, i) => (
              <li key={d.day}>
                {d.mood ? <MoodWisp level={d.mood} className="mx-auto w-full max-w-11" /> : <span aria-hidden className="mood-none" />}
                <span aria-hidden className="text-base text-mist">{WEEKDAYS[i][0]}</span>
                <span className="sr-only">{WEEKDAYS[i]}: {d.mood ? moodLabel(d.mood) : "no check-in"}</span>
              </li>
            ))}
          </ol>
        ) : <p className="text-mist">No check-ins this week.</p>}
        {isHeavyWeek(r.days.flatMap((d) => d.mood || [])) && (
          <p className="chat-note">This week looks heavy. You don't have to carry it alone: talk to someone you trust, or to a doctor if it goes on. In the Philippines, the NCMH Crisis Hotline at 1553 is free and open 24 hours.</p>
        )}
        {patterns.found.map((p) => (
          <div key={p.id} className="readout flex items-center gap-3">
            <Icon name={p.id} className="size-7 shrink-0 text-glow" />
            <p>{PATTERN[p.id]} you felt {p.with > p.without ? "better" : "lower"}: {score(p.with)} out of 5, against {score(p.without)} on other days.</p>
          </div>
        ))}
        {r.days.some((d) => d.mood) && <p className="text-base text-mist">{patterns.found.length ? `From up to ${MOOD_WEEKS} weeks of check-ins. It's a pattern, not proof.` : patterns.compared ? "No clear link between your mood and your sleep or workouts yet." : "Keep checking in and logging sleep, and patterns will show here."}</p>}
      </Panel>

      {numbers && (
        <Panel className="space-y-1">
          <PanelTitle icon="scale">Weight</PanelTitle>
          {weight ? (
            <>
              <p><strong className="font-display text-2xl font-semibold">{weight.kg} kg</strong> average at the end of {back ? "the week" : "this week so far"}.</p>
              <p className="text-base text-mist">{weight.change === null ? "Weigh in each week to see how it moves." : weight.change ? `${Math.abs(weight.change)} kg ${weight.change < 0 ? "down" : "up"} from the week before.` : "Same as the week before."}</p>
            </>
          ) : <p className="text-mist">{entries ? "No weigh-in this week. Once a week is enough." : "Loading your weigh-ins…"}</p>}
        </Panel>
      )}
    </>
  );
}
