import { weekGrid } from "./feats";
import type { Hero } from "./hero";
import { proteinGoal, totalsOf } from "./meals";
import type { Quest, QuestDay } from "./quests";
import { dayCounts } from "./streak";
import { totalMl, waterGoal } from "./water";
import { roundKg, trendOf, type WeighIn } from "./weight";
import { isTrainingDay } from "./workout";

/** What the report follows. On rest days the stretch takes the workout's place. */
export const HABITS = [
  { id: "move", label: "Move", icon: "train", tip: "Put your workouts in your calendar, like any other plan." },
  { id: "steps", label: "Steps", icon: "steps", tip: "A 10-minute walk after each meal adds up fast." },
  { id: "protein", label: "Protein", icon: "protein", tip: "Start each meal with the egg, fish, chicken or tofu." },
  { id: "water", label: "Water", icon: "water", tip: "Keep a full bottle where you can see it." },
  { id: "sleep", label: "Sleep", icon: "sleep", tip: "Put the phone away 30 minutes before bed." },
] as const;
export type Habit = (typeof HABITS)[number];

/** `off` is before the hero began, and `ahead` has not come yet. */
export type ReportDay = {
  day: string;
  when: "off" | "past" | "today" | "ahead";
  done: Habit["id"][];
  counted: boolean;
  planned: boolean;
  trained: boolean;
  minutes: number;
  /** Minutes of exercise outside the quests. */
  active: number;
  ml: number;
  kcal: number;
  proteinG: number;
  /** Minutes slept the night before. */
  slept: number;
  /** 1 to 5, or 0 without a check-in. */
  mood: number;
};

const habitOf = (quest: string) => (quest === "train" || quest === "recover" ? "move" : (quest as Exclude<Quest["id"], "train" | "recover">));
const average = (numbers: number[]) => (numbers.length ? numbers.reduce((a, n) => a + n, 0) / numbers.length : null);

function dayOf(day: string, today: string, hero: Pick<Hero, "profile" | "startedOn">, d: QuestDay | undefined): ReportDay {
  const rest = d ? d.quests.some((q) => q.id === "recover") : !isTrainingDay(hero.profile, day);
  return {
    day,
    when: day > today ? "ahead" : day === today ? "today" : day < hero.startedOn ? "off" : "past",
    done: (d?.done ?? []).map(habitOf),
    counted: dayCounts(d),
    planned: !rest,
    trained: !rest && (!!d?.workout || !!d?.done.includes("train")),
    minutes: d?.workout?.minutes ?? 0,
    active: d?.active ?? 0,
    ml: totalMl(d?.drinks),
    slept: d?.sleep?.minutes ?? 0,
    mood: d?.mood?.level ?? 0,
    ...totalsOf(d?.meals),
  };
}

/** One week, Monday to Sunday, `back` weeks ago. Today counts only for what is already done, so a morning never looks bad. */
export function reportOf(hero: Pick<Hero, "profile" | "targets" | "startedOn">, today: string, back: number, saved: Record<string, QuestDay>) {
  const days = weekGrid(today, back + 1)[0].map((day) => dayOf(day, today, hero, saved[day]));
  const live = days.filter((d) => d.when === "past" || d.when === "today");
  const habits = HABITS.map((habit) => {
    const hits = live.filter((d) => d.done.includes(habit.id)).length;
    return { ...habit, hits, of: live.filter((d) => d.when === "past" || d.done.includes(habit.id)).length };
  });
  const hits = habits.reduce((a, h) => a + h.hits, 0);
  const of = habits.reduce((a, h) => a + h.of, 0);

  // Advice needs a few days to stand on, and a clear strongest and weakest habit.
  const ranked = [...habits].sort((a, b) => b.hits / (b.of || 1) - a.hits / (a.of || 1));
  const [best, weak] = [ranked[0], ranked[4]];
  const enough = live.length >= 3 && hits > 0;
  const perfect = hits === of;
  const drank = live.filter((d) => d.ml), ate = live.filter((d) => d.kcal), nights = live.filter((d) => d.slept);
  const ml = average(drank.map((d) => d.ml)), kcal = average(ate.map((d) => d.kcal)), proteinG = average(ate.map((d) => d.proteinG)), slept = average(nights.map((d) => d.slept));
  return {
    days,
    habits,
    score: of ? Math.round((hits / of) * 100) : null,
    empty: !live.some((d) => d.done.length || d.counted || d.trained || d.active || d.ml || d.kcal || d.slept || d.mood),
    best: enough ? best : null,
    focus: enough && !perfect ? weak : null,
    workouts: live.filter((d) => d.trained).length,
    planned: days.filter((d) => d.when !== "off" && d.planned).length,
    minutes: live.reduce((a, d) => a + d.minutes, 0),
    active: live.reduce((a, d) => a + d.active, 0),
    counted: live.filter((d) => d.counted).length,
    liveDays: live.length,
    water: { days: drank.length, ml: ml === null ? null : Math.round(ml / 50) * 50, goal: lastOf(days, saved, (d) => waterGoal(d, hero)) },
    sleep: { days: nights.length, minutes: slept === null ? null : Math.round(slept / 5) * 5 },
    food: {
      days: ate.length,
      kcal: kcal === null ? null : Math.round(kcal / 10) * 10,
      proteinG: proteinG === null ? null : Math.round(proteinG),
      proteinGoal: lastOf(days, saved, (d) => proteinGoal(d, hero)),
    },
  };
}
export type Report = ReturnType<typeof reportOf>;

/** Goals as they stood on the last saved day of the week. */
const lastOf = (days: ReportDay[], saved: Record<string, QuestDay>, goal: (d: QuestDay | null) => number) =>
  goal(saved[days.findLast((d) => saved[d.day])?.day ?? ""] ?? null);

/** The 7-day average weight at the end of a week, and its change from the week before. */
export function weightIn(entries: WeighIn[], week: string[], before: string[]) {
  const trend = trendOf(entries);
  const lastIn = (days: string[]) => trend.findLast((e) => e.day >= days[0] && e.day <= days[6])?.kg;
  const now = lastIn(week), then = lastIn(before);
  return now === undefined ? null : { kg: roundKg(now), change: then === undefined ? null : roundKg(now - then) };
}

export const scoreTitle = (score: number) =>
  score >= 90 ? "Legendary week" : score >= 70 ? "Strong week" : score >= 45 ? "Steady week" : score > 0 ? "Building up" : "A fresh start";
