import { addActivity, LIMITS, removeActivity, stepGoalOf, type Activity } from "./activity";
import type { Food } from "./foods";
import type { Hero } from "./hero";
import { addMeal, MAX_MEALS, mealOf, proteinGoal, removeMeal } from "./meals";
import { setMood, type Mood } from "./mood";
import { questsFor, setQuest, setRest, type QuestDay } from "./quests";
import { setSleep } from "./sleep";
import { MINIMUM, setMinimum } from "./streak";
import { addDrink, DAILY_LIMIT_ML, removeDrink, totalMl, waterGoal, type Drink } from "./water";
import { finishWorkout, type Workout } from "./workout";

/** Something logged for a day. `kind` is the address under /api, and `data` is what it takes. Sending one twice changes nothing. */
export type Change = { day: string } & (
  | { kind: "quests"; data: { id: string; done: boolean } }
  | { kind: "water"; data: { add: Drink } | { remove: string } }
  | { kind: "meals"; data: { add: { id: string; food: Food; qty: number } } | { remove: string } }
  | { kind: "sleep"; data: { sleep: { bed: string; wake: string } | null } }
  | { kind: "mood"; data: { mood: Partial<Mood> | null } }
  | { kind: "rest"; data: { rest: boolean } }
  | { kind: "activity"; data: { add: Activity } | { remove: string } }
  | { kind: "workout"; data: Workout & { planned: number } }
);

/** How many days late an entry made without internet can still arrive. */
export const LATE_DAYS = 7;
/** Whether an entry for `day` can be saved on `now`. Only ones that were waiting on a phone may be late. */
export function canSave(day: string, now: string, late = false): boolean {
  if (day === now) return true;
  const at = /^\d{4}-\d\d-\d\d$/.test(day) ? Date.parse(day) : NaN;
  if (!late || Number.isNaN(at) || new Date(at).toISOString().slice(0, 10) !== day) return false;
  const gap = Math.round((Date.parse(now) - at) / 86_400_000);
  return gap > 0 && gap <= LATE_DAYS;
}

/** Why a day can't hold what was just added. The server and the phone both check it. */
export function tooMuch(day: QuestDay): string | null {
  if (totalMl(day.drinks) > DAILY_LIMIT_ML) return "That's more than 6 L today. Too much water can be harmful, so please stop here.";
  if ((day.meals?.length ?? 0) > MAX_MEALS) return `Today's log is full at ${MAX_MEALS} foods. Remove one to add another.`;
  if ((day.acts?.length ?? 0) > LIMITS.perDay) return `That's already ${LIMITS.perDay} exercises today. Remove one to add another.`;
  return null;
}

/** The day after a change, worked out the way the server will. Null when nothing would change. */
function apply(hero: Hero, day: QuestDay, c: Change): QuestDay | null {
  const { progress } = hero;
  switch (c.kind) {
    case "quests": return (c.data.id === MINIMUM.id ? setMinimum(progress, day, c.data.done) : setQuest(progress, day, c.data.id, c.data.done))?.day ?? null;
    case "water": return ("add" in c.data ? addDrink(progress, day, c.data.add, waterGoal(day, hero)) : removeDrink(progress, day, c.data.remove, waterGoal(day, hero)))?.day ?? null;
    case "meals": {
      if ("remove" in c.data) return removeMeal(progress, day, c.data.remove, proteinGoal(day, hero))?.day ?? null;
      const { id, food, qty } = c.data.add;
      return addMeal(progress, day, mealOf(id, food, qty), proteinGoal(day, hero))?.day ?? null;
    }
    case "sleep": return setSleep(progress, day, c.data.sleep)?.day ?? null;
    case "mood": return setMood(day, c.data.mood);
    case "rest": return setRest(hero, c.day, day, c.data.rest);
    case "activity": return ("add" in c.data ? addActivity(progress, day, c.data.add, stepGoalOf(hero)) : removeActivity(progress, day, c.data.remove, stepGoalOf(hero)))?.day ?? null;
    case "workout": return finishWorkout(progress, day, { minutes: c.data.minutes, moves: c.data.moves, ...(c.data.feel && { feel: c.data.feel }) })?.day ?? null;
  }
}

/** A day with the changes that are still on their way. The same `saved` comes back when they make no difference. */
export function withChanges(hero: Hero, day: string, saved: QuestDay | null, changes: Change[]): QuestDay | null {
  const start = saved ?? { quests: questsFor(hero, day), done: [] };
  const end = changes.filter((c) => c.day === day).reduce((d, c) => apply(hero, d, c) ?? d, start);
  return end === start || sameDay(end, start) ? saved : end;
}
const sameDay = (a: QuestDay, b: QuestDay) => {
  const parts = (d: QuestDay) => JSON.stringify([[...d.done].sort(), !!d.minimum, !!d.rest, d.drinks?.map((x) => x.id) ?? [], d.meals?.map((x) => x.id) ?? [], d.sleep && [d.sleep.bed, d.sleep.wake], d.mood && [d.mood.level, d.mood.note ?? ""], !!d.workout, d.acts?.map((x) => x.id) ?? []]);
  return parts(a) === parts(b);
};
