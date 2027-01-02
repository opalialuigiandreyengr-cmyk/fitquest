import type { QuestDay } from "./quests";
import { SLEEP_GOAL } from "./sleep";

/** From 1, rough, to 5, great. */
export const MOODS = ["Rough", "Low", "Okay", "Good", "Great"] as const;
export const NOTE_MAX = 280;
/** How a day felt. It gives no XP, so there is never a reason to pretend. */
export type Mood = { level: number; note?: string };

export const moodLabel = (level: number) => MOODS[Math.min(5, Math.max(1, Math.round(level))) - 1];

/**
 * Changes or removes the day's mood. A part that is left out stays as it was, so a quick tap never undoes a note
 * that was just saved. Returns null when nothing would change.
 */
export function setMood(day: QuestDay, change: Partial<Mood> | null): QuestDay | null {
  const { mood: before, ...rest } = day;
  if (!change) return before ? rest : null;
  const level = change.level ?? before?.level, note = change.note === undefined ? before?.note : change.note.trim();
  if (!level || (before?.level === level && (before.note ?? "") === (note ?? ""))) return null;
  return { ...rest, mood: { level, ...(note && { note }) } };
}

export const moodReply = (level: number) =>
  level >= 4 ? "Good to hear. Remember what helped today."
    : level === 3 ? "An okay day still counts."
    : "Thanks for being honest. On a hard day the easy quest is enough. If it stays heavy, talk to someone you trust.";

const average = (n: number[]) => n.reduce((a, b) => a + b, 0) / n.length;
/** Each side needs this many days before they are compared. */
const ENOUGH = 3;
const CLEAR_GAP = 0.5;

export type Pattern = { id: "sleep" | "train"; with: number; without: number; days: number };

/** Compares mood on days with and without enough sleep, and with and without a workout. Days that can't be told apart are left out. */
export function moodPatterns(days: QuestDay[]): { compared: boolean; found: Pattern[] } {
  const rated = days.filter((d) => d.mood);
  const tests: [Pattern["id"], (d: QuestDay) => boolean | null][] = [
    ["sleep", (d) => (d.sleep ? d.sleep.minutes >= SLEEP_GOAL : d.done.includes("sleep") || null)],
    ["train", (d) => d.done.includes("train") || (!!d.workout && !d.quests.some((q) => q.id === "recover"))],
  ];
  const all = tests.flatMap(([id, test]) => {
    const on = rated.filter((d) => test(d) === true).map((d) => d.mood!.level), off = rated.filter((d) => test(d) === false).map((d) => d.mood!.level);
    return on.length >= ENOUGH && off.length >= ENOUGH ? [{ id, with: average(on), without: average(off), days: on.length + off.length }] : [];
  });
  return { compared: all.length > 0, found: all.filter((p) => Math.abs(p.with - p.without) >= CLEAR_GAP) };
}

/** Four low days in a week is worth a kind word. */
export const isHeavyWeek = (levels: number[]) => levels.filter((n) => n <= 2).length >= 4;
