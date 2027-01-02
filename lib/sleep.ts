import { plannedSleepHours, type Progress } from "./game";
import { crossTarget, type QuestDay } from "./quests";

/** Last night's sleep, kept with the day the person woke up. Times are HH:MM. */
export type Sleep = { bed: string; wake: string; minutes: number };

/** The quest's 7 hours. */
export const SLEEP_GOAL = 420;
export const SLEEP_LIMITS = { min: 30, max: 16 * 60 };

/** From bedtime to waking, past midnight if needed. */
export const sleepMinutes = (bed: string, wake: string) => Math.round(plannedSleepHours(bed, wake) * 60);
export const isLikely = (minutes: number) => minutes >= SLEEP_LIMITS.min && minutes <= SLEEP_LIMITS.max;

/** Minutes in words, like "7 h 30 min". */
export function sleepText(minutes: number): string {
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return [h && `${h} h`, (m || !h) && `${m} min`].filter(Boolean).join(" ");
}

/** Saves last night's sleep, or removes it with null. Returns null when nothing would change. */
export function setSleep(progress: Progress, day: QuestDay, times: { bed: string; wake: string } | null) {
  const { sleep: before, ...rest } = day;
  if (times ? before?.bed === times.bed && before.wake === times.wake : !before) return null;
  const sleep = times && { ...times, minutes: sleepMinutes(times.bed, times.wake) };
  return crossTarget(progress, sleep ? { ...rest, sleep } : rest, "sleep", SLEEP_GOAL, before?.minutes ?? 0, sleep?.minutes ?? 0);
}

/** A kind word about the night. Never blame, and never a push to train hard on no sleep. */
export function sleepNote(minutes: number): string {
  if (minutes < 300) return "That was a short night. Go easy today, and rest if you feel unsteady.";
  if (minutes < SLEEP_GOAL) return `${sleepText(SLEEP_GOAL - minutes)} short of 7 hours. Try going to bed a little earlier tonight.`;
  return minutes <= 600 ? "Well rested! Sleep quest cleared." : "Sleep quest cleared. Most adults feel best with 7 to 9 hours.";
}
