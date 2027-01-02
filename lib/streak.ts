import type { Progress } from "./game";
import { applyReward, type QuestDay } from "./quests";

/**
 * The hero's `streak`. Everything here is how things stood when `day` began, except `counted`, which
 * says whether that day reached the goal. Keeping them apart is what makes undoing exact.
 */
export type Streak = {
  day: string;
  counted: boolean;
  /** Days in the streak. Days covered by a shield keep it, but don't add to it. */
  count: number;
  best: number;
  shields: number;
  /** Shields spent on the days just missed. */
  used: number;
  /** How long the streak was that ended, until a day counts again. */
  lost: number;
};

/** Clearing this many quests makes a day count. So does the minimum quest. */
export const DAY_GOAL = 3;
export const SHIELD_EVERY = 7;
export const MAX_SHIELDS = 2;
/** Losing a streak of at least this long brings the comeback quest. */
export const COMEBACK_FROM = 3;
export const COMEBACK = { xp: 30, gold: 10 };
export const MINIMUM = { id: "minimum", title: "Move gently for 5 minutes", hint: "A slow walk or easy stretches. Skip anything that hurts.", xp: 10, gold: 0 };

export const dayCounts = (day: Pick<QuestDay, "done" | "minimum"> | null | undefined) => !!day && (!!day.minimum || day.done.length >= DAY_GOAL);
export const hasComeback = (s: Streak) => s.lost >= COMEBACK_FROM;

const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** The streak with its own day added in. */
export function streakNow(s: Streak): Streak {
  if (!s.counted) return s;
  const count = s.count + 1;
  return { ...s, count, best: Math.max(s.best, count), shields: count % SHIELD_EVERY === 0 ? Math.min(MAX_SHIELDS, s.shields + 1) : s.shields, lost: 0 };
}

/** The streak as `day` begins. Missed days use up shields, or end it when there aren't enough. */
export function streakOn(saved: Streak | undefined, day: string): Streak {
  if (!saved) return { day, counted: false, count: 0, best: 0, shields: 0, used: 0, lost: 0 };
  const gap = daysBetween(saved.day, day);
  if (gap <= 0) return saved;
  const next = { ...streakNow(saved), day, counted: false, used: 0 };
  const missed = gap - (saved.counted ? 1 : 0);
  if (!missed || !next.count) return next;
  // Shields are never spent on a streak they can't save.
  return missed <= next.shields ? { ...next, shields: next.shields - missed, used: missed } : { ...next, count: 0, lost: next.count };
}

/** Updates the streak after a change to `day`, and pays the comeback reward or takes it back. */
export function updateStreak(progress: Progress, saved: Streak | undefined, day: string, before: QuestDay, after: QuestDay): { progress: Progress; streak: Streak } {
  // A late entry for a day the streak has already moved past can't change it.
  if (saved && saved.day > day) return { progress, streak: saved };
  const streak = { ...streakOn(saved, day), counted: dayCounts(after) };
  const was = dayCounts(before);
  return {
    streak,
    progress: hasComeback(streak) && was !== streak.counted ? applyReward(progress, COMEBACK, streak.counted ? 1 : -1) : progress,
  };
}

/** Marks the minimum quest cleared or not. Returns null when nothing would change. */
export function setMinimum(progress: Progress, day: QuestDay, done: boolean) {
  if (!!day.minimum === done) return null;
  return { progress: applyReward(progress, MINIMUM, done ? 1 : -1), day: { ...day, minimum: done } };
}
