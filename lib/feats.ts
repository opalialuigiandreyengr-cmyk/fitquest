import type { QuestDay } from "./quests";
import { MOVES, moveOf, type MoveId, type Workout } from "./workout";

export type Best = { amount: number; day: string };
/** All-time workout totals and the best single set of each move. Kept on the hero's document. */
export type Feats = { gates: number; minutes: number; best: Partial<Record<MoveId, Best>> };
/** A day with a cleared gate. `rest` marks a gentle rest-day gate. */
export type PastWorkout = { day: string; workout: Workout; rest: boolean };

const isMove = (id: string): id is MoveId => Object.hasOwn(MOVES, id);
/** Stretches are for easing off, so they never set records. */
export const canRecord = (id: string): id is MoveId => isMove(id) && moveOf(id).slot !== "stretch";

/** The biggest set of each move in one workout. */
function bestSets(workout: Workout): [MoveId, number][] {
  const best = new Map<MoveId, number>();
  for (const { id, sets } of workout.moves) if (canRecord(id) && sets.length) best.set(id, Math.max(best.get(id) ?? 0, ...sets));
  return [...best];
}

export const noFeats = (): Feats => ({ gates: 0, minutes: 0, best: {} });

export function addWorkout(feats: Feats, workout: Workout, day: string): Feats {
  const best = { ...feats.best };
  for (const [id, amount] of bestSets(workout)) if (amount > (best[id]?.amount ?? 0)) best[id] = { amount, day };
  return { gates: feats.gates + 1, minutes: feats.minutes + workout.minutes, best };
}

/** Works the totals out from saved days, oldest first, so a tie keeps its earliest date. */
export const featsFrom = (past: PastWorkout[]) =>
  [...past].sort((a, b) => a.day.localeCompare(b.day)).reduce((f, p) => addWorkout(f, p.workout, p.day), noFeats());

/** Moves that went past an earlier best. The first time a move is done only sets its starting mark. */
export const newRecords = (feats: Feats, workout: Workout) =>
  bestSets(workout).flatMap(([id, amount]) => {
    const before = feats.best[id]?.amount;
    return before && amount > before ? [{ id, amount, before }] : [];
  });

/** Days with a cleared gate, newest first. */
export const pastFrom = (days: [string, QuestDay][]): PastWorkout[] =>
  days
    .flatMap(([day, d]) => (d.workout ? [{ day, workout: d.workout, rest: !!d.quests?.some((q) => q.id === "recover") }] : []))
    .sort((a, b) => b.day.localeCompare(a.day));

const shift = (day: string, by: number) => new Date(Date.parse(day) + by * 86_400_000).toISOString().slice(0, 10);
/** The Monday that starts the week `back` weeks before this one. */
export const weekStart = (day: string, back = 0) => shift(day, -((new Date(Date.parse(day)).getUTCDay() + 6) % 7) - back * 7);
/** Every day of the last `weeks` weeks, Monday to Sunday, oldest week first. */
export const weekGrid = (day: string, weeks: number) =>
  Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => shift(weekStart(day, weeks - 1 - w), d)));
