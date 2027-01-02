import type { QuestDay } from "./quests";
import { MOVES, moveOf, type Grown, type MoveId, type Workout } from "./workout";

export type Best = { amount: number; day: string; /** Weight of a dumbbell. */ kg?: number };
/** All-time workout totals and the best single set of each move. Kept on the hero's document. */
export type Feats = { gates: number; minutes: number; best: Partial<Record<MoveId, Best>>; /** The dumbbell last used for each move. */ load?: Partial<Record<MoveId, number>>; /** How much to do next time, worked out by lib/growth.ts. */ next?: Grown };
/** A day with a cleared gate. `rest` marks a gentle rest-day gate. */
export type PastWorkout = { day: string; workout: Workout; rest: boolean };

const isMove = (id: string): id is MoveId => Object.hasOwn(MOVES, id);
/** Stretches are for easing off, so they never set records. */
export const canRecord = (id: string): id is MoveId => isMove(id) && moveOf(id).slot !== "stretch";

type Done = { amount: number; kg?: number };
/** Heavier is better, and then more. */
export const beats = (a: Done, b: Done | undefined) => !b || (a.kg ?? 0) > (b.kg ?? 0) || ((a.kg ?? 0) === (b.kg ?? 0) && a.amount > b.amount);
/** Going past an earlier best. The first set of a move, or its first with a weight, is only a starting mark. */
export const isRecord = (a: Done, best: Done | undefined) => !!best && (!a.kg || !!best.kg) && beats(a, best);

/** One set in words, like "10 kg × 8" or "12". */
export const markText = ({ amount, kg }: Done) => (kg ? `${kg} kg × ${amount}` : `${amount}`);

/** A move's sets in words, like "8, 8 reps at 10 kg, then 6 at 12 kg". */
export function setsText(id: MoveId, sets: number[], kg?: number[]): string {
  const groups: { kg: number; sets: number[] }[] = [];
  sets.forEach((n, i) => {
    const load = kg?.[i] ?? 0;
    if (groups.at(-1)?.kg === load) groups.at(-1)!.sets.push(n);
    else groups.push({ kg: load, sets: [n] });
  });
  const unit = moveOf(id).unit === "secs" ? " s" : " reps";
  return groups.map((g, i) => `${g.sets.join(", ")}${i ? "" : unit}${g.kg ? ` at ${g.kg} kg` : ""}`).join(", then ");
}

/** The best set of each move in one workout. */
function bestSets(workout: Workout): [MoveId, Done][] {
  const best = new Map<MoveId, Done>();
  for (const { id, sets, kg } of workout.moves) {
    if (!canRecord(id)) continue;
    sets.forEach((amount, i) => {
      const set = kg?.[i] ? { amount, kg: kg[i] } : { amount };
      if (beats(set, best.get(id))) best.set(id, set);
    });
  }
  return [...best];
}

export const noFeats = (): Feats => ({ gates: 0, minutes: 0, best: {} });

export function addWorkout(feats: Feats, workout: Workout, day: string): Feats {
  const best = { ...feats.best };
  for (const [id, set] of bestSets(workout)) if (beats(set, best[id])) best[id] = { ...set, day };
  const load = { ...feats.load };
  for (const { id, kg } of workout.moves) {
    const used = kg?.filter(Boolean).at(-1);
    if (used && isMove(id)) load[id] = used;
  }
  return { gates: feats.gates + 1, minutes: feats.minutes + workout.minutes, best, ...(Object.keys(load).length && { load }), ...(feats.next && { next: feats.next }) };
}

/** Works the totals out from saved days, oldest first, so a tie keeps its earliest date. */
export const featsFrom = (past: PastWorkout[]) =>
  [...past].sort((a, b) => a.day.localeCompare(b.day)).reduce((f, p) => addWorkout(f, p.workout, p.day), noFeats());

/** Moves that went past an earlier best. */
export const newRecords = (feats: Feats, workout: Workout) =>
  bestSets(workout).flatMap(([id, set]) => {
    const before = feats.best[id];
    return before && isRecord(set, before) ? [{ id, ...set, before }] : [];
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
