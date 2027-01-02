import { bmiOf } from "./body";
import { MIN_HEALTHY_BMI, type Profile } from "./profile";

/** How long a fast can aim for, in hours. Never offer longer: the coach is held to the same limit. */
export const FASTS = {
  12: { label: "12 hours", hint: "Gentle. Mostly while you sleep." },
  14: { label: "14 hours", hint: "A later breakfast." },
  16: { label: "16 hours", hint: "The longest here. Only if 14 feels easy." },
} as const;
export type FastHours = keyof typeof FASTS;
export const FAST_IDS = Object.keys(FASTS).map(Number) as FastHours[];
const HOUR = 3_600_000;
export const MAX_FAST = 16 * HOUR;
/** Time to eat properly between two fasts, so they can't be joined into a longer one. */
export const EATING_HOURS = 8;
/** The last meal can be at most this long ago when a fast starts. */
const BACK_HOURS = 12;
/** Shorter ones are taps by mistake, and aren't kept. */
const SHORTEST = HOUR / 2;
const KEPT = 120;

/** Times are in milliseconds. */
export type Fast = { start: number; hours: FastHours };
export type PastFast = Fast & { end: number };
/** Kept on the hero's document. `past` is oldest first. */
export type Fasting = { now?: Fast; past?: PastFast[] };

/** Why someone shouldn't fast without a doctor, or null when the timer is fine for them. */
export function fastingBlock(p: Pick<Profile, "healthFlags" | "weightKg" | "heightCm">): "health" | "weight" | null {
  if (p.healthFlags.length) return "health";
  return bmiOf(p.weightKg, p.heightCm) < MIN_HEALTHY_BMI ? "weight" : null;
}

const clock = new Intl.DateTimeFormat("en-PH", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Manila" });
export const clockText = (at: number) => clock.format(at);
/** HH:MM in the Philippines, for a time box. */
export const clockValue = (at: number) => new Date(at + 8 * HOUR).toISOString().slice(11, 16);
/** The last time a clock in the Philippines showed this, up to now. */
export function lastTimeAt(value: string, now: number): number {
  const [h, m] = value.split(":").map(Number);
  const day = Math.floor((now + 8 * HOUR) / (24 * HOUR)) * 24 * HOUR - 8 * HOUR;
  const at = day + h * HOUR + m * 60_000;
  return at > now ? at - 24 * HOUR : at;
}

/** When the next fast may start, in case the last one was a moment ago. */
export const nextStart = (f: Fasting | undefined) => (f?.past?.length ? f.past.at(-1)!.end + EATING_HOURS * HOUR : 0);

/** Starts a fast. A text answer says why it can't. The same again, or a double tap, changes nothing. */
export function startFast(f: Fasting = {}, fast: Fast, now: number): Fasting | string {
  if (f.now) return f;
  if (fast.start > now + 60_000) return "That time hasn't come yet.";
  if (fast.start < now - BACK_HOURS * HOUR) return `Your last meal can be at most ${BACK_HOURS} hours ago. Eat something first, then start.`;
  if (fast.start < nextStart(f)) return `Give yourself ${EATING_HOURS} hours to eat well between fasts. The next one can start from ${clockText(nextStart(f))}.`;
  return { ...f, now: { start: fast.start, hours: fast.hours } };
}

/** Ends the fast at the time of eating, or drops it with null. Time past the limit is never counted. */
export function endFast(f: Fasting = {}, end: number | null, now: number): Fasting | string {
  const { now: fast, ...rest } = f;
  if (!fast) return f;
  if (end === null) return rest;
  if (end > now + 60_000 || end < fast.start) return `Choose a time after ${clockText(fast.start)}, when you started.`;
  if (end - fast.start < SHORTEST) return rest;
  return { past: [...(f.past ?? []), { ...fast, end: Math.min(end, fast.start + MAX_FAST) }].slice(-KEPT) };
}

export const removeFast = (f: Fasting = {}, start: number): Fasting => ({ ...f, past: (f.past ?? []).filter((p) => p.start !== start) });

/** Where a running fast is. `over` means the timer has stopped at the limit. */
export function fastNow(fast: Fast, now: number) {
  const spent = Math.min(MAX_FAST, Math.max(0, now - fast.start)), goal = fast.hours * HOUR;
  return { minutes: Math.floor(spent / 60_000), share: Math.min(1, spent / goal), until: fast.start + goal, done: spent >= goal, over: now - fast.start >= MAX_FAST };
}
export const lengthOf = (f: PastFast) => Math.round((f.end - f.start) / 60_000);
