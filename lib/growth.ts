import type { Feats } from "./feats";
import type { Profile } from "./profile";
import { choicesFor, MOVES, moveOf, startOf, type Grown, type MoveId, type Workout } from "./workout";

/**
 * How workouts get harder, or easier. A move goes up a small step once it was finished twice in a row, or at once when
 * it felt easy. It comes down when it felt too hard, or fell short twice in a row.
 */
type Who = Pick<Profile, "experience" | "healthFlags">;

/** Dumbbell moves with this many are ready for more weight, starting again from fewer. */
export const HEAVIER = { at: 12, from: 8 };
/** More than this is never saved, whatever was typed. */
const MOST = { reps: 100, secs: 600 };

const stepOf = (id: MoveId, amount: number) => (moveOf(id).unit === "secs" ? (amount >= 120 ? 15 : 5) : amount >= 20 ? 2 : 1);
/** As far as the app pushes by itself. Someone who does more keeps what they did. */
function topOf(id: MoveId, who: Who): number {
  const m = moveOf(id);
  // Nobody with a health condition is pushed past the start.
  if (who.healthFlags.length) return startOf(id, who.experience) ?? m.amount.some;
  return m.load ? 20 : m.unit === "secs" ? Math.round((m.amount.regular * 1.5) / 5) * 5 : Math.round(m.amount.regular * 1.5);
}

/** What every move of this workout should be next time. Entries without an aim, like warm-ups, change nothing. */
export function grow(feats: Pick<Feats, "next" | "load">, workout: Workout, day: string, who: Who): Grown {
  const grown: Grown = { ...feats.next };
  for (const { id: name, sets, kg, aim } of workout.moves) {
    if (!aim || !Object.hasOwn(MOVES, name)) continue;
    const id = name as MoveId, load = kg?.at(-1) || 0, before = feats.load?.[id] ?? 0;
    // With another dumbbell the old number says nothing, so what was done with this one counts.
    const moved = !!load && load !== before;
    const low = Math.min(...sets.filter((_, i) => !moved || kg![i] === load));
    const asked = moved ? low : aim.amount, full = sets.length >= aim.sets;
    const old = grown[id]?.level === who.experience ? grown[id] : undefined;
    const top = topOf(id, who), least = Math.max(1, Math.ceil((moveOf(id).amount[who.experience] ?? moveOf(id).opens?.start ?? 2) / 2));
    const up = (n: number) => (n >= top ? n : Math.min(top, n + stepOf(id, n)));

    let amount = asked, row = moved ? 0 : (old?.row ?? 0);
    if (workout.feel === "hard") {
      amount = low < asked ? low : asked - stepOf(id, asked);
      row = 0;
    } else if (low < asked) {
      row = Math.min(row, 0) - 1;
      if (row <= -2) [amount, row] = [low, 0];
    } else if (full) {
      // Doing more than asked counts, but one great day doesn't set a far harder one.
      const did = Math.min(low, Math.max(asked + stepOf(id, asked), Math.round(asked * 1.5)));
      row = Math.max(row, 0) + 1;
      if (workout.feel === "easy") [amount, row] = [up(did), 0];
      else if (did > asked) [amount, row] = [did, 0];
      else if (row >= 2) [amount, row] = [up(asked), 0];
    }
    if (who.healthFlags.length) amount = Math.min(amount, Math.max(top, 1));
    amount = Math.min(MOST[moveOf(id).unit], Math.max(Math.min(least, asked), amount));
    const was = amount !== aim.amount && !moved ? aim.amount : undefined;
    grown[id] = { amount, day: old && old.day > day ? old.day : day, level: who.experience, row, ...(was && { was }) };
  }
  return grown;
}

/** What changes after a workout, for showing before it is saved. */
export function growthOf(feats: Pick<Feats, "next" | "load">, workout: Workout, day: string, who: Profile) {
  const next = grow(feats, workout, day, who), slots = [...new Set(Object.values(MOVES).map((m) => m.slot))];
  const open = (grown?: Grown) => slots.flatMap((s) => choicesFor(s, who, grown)), had = open(feats.next);
  return {
    changed: workout.moves.flatMap(({ id, aim }) => { const n = aim && next[id as MoveId]; return n?.was ? [{ id: id as MoveId, from: n.was, to: n.amount }] : []; }),
    /** Whether one more good workout raises something. */
    soon: workout.moves.some(({ id, aim }) => aim && next[id as MoveId]?.row === 1),
    opened: open(next).filter((id) => !had.includes(id)),
  };
}

/** A next dumbbell to look for. */
export const heavier = (kg: number) => Math.round((kg + Math.max(1, kg * 0.1)) * 2) / 2;
