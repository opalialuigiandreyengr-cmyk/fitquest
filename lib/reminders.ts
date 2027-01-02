import { clockValue, fastNow } from "./fasting";
import type { Hero } from "./hero";
import type { Profile } from "./profile";
import type { QuestDay } from "./quests";
import { DAY_GOAL, dayCounts } from "./streak";
import { totalMl, waterGoal } from "./water";

/** Kept on the hero's document. `on` is true while at least one phone gets them. Times are in the Philippines. */
export type Reminders = { on: boolean; quests: boolean; questsAt: string; water: boolean; fast: boolean };
export const DEFAULTS: Reminders = { on: false, quests: true, questsAt: "19:00", water: false, fast: true };

/** Nothing is ever sent outside these hours. */
export const DAY_STARTS = "07:00", DAY_ENDS = "22:00";
/** The latest quest reminder, so a late one still lands before the quiet hours. */
export const LATEST = "21:30";
export const goodTime = (at: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(at) && at >= DAY_STARTS && at <= LATEST;

/** When water is checked, and the share of the day's goal that is fine by then. */
const WATER = [["10:00", 0.25], ["14:00", 0.5], ["17:00", 0.7]] as const;
/** A reminder this late is dropped, so turning one on at night doesn't send the day's old ones. */
const LATE_MINUTES = 60;
const HOUR = 3_600_000;

/** A heart or kidney problem can mean a doctor's limit on fluids, so the app never pushes water then. */
export const canNudgeWater = (p: Pick<Profile, "healthFlags">) => !p.healthFlags.some((f) => f === "heart" || f === "kidney");

/** What the phone shows. `key` is used once, so nothing is ever sent twice. */
export type Push = { key: string; title: string; body: string; url: string; tag: string };
const minutes = (at: string) => Number(at.slice(0, 2)) * 60 + Number(at.slice(3));

/** The reminders to send now. Anyone can see a lock screen, so they never say a number about the body or food. */
export function dueNow(hero: Hero, today: string, day: QuestDay | null, sent: string[], now: number): Push[] {
  const r = hero.reminders, clock = clockValue(now);
  if (!r?.on || clock < DAY_STARTS || clock >= DAY_ENDS) return [];
  const isTime = (at: string) => minutes(clock) >= minutes(at) && minutes(clock) < minutes(at) + LATE_MINUTES;
  const due: Push[] = [];

  if (r.quests && isTime(r.questsAt) && !dayCounts(day)) {
    const left = DAY_GOAL - (day?.done.length ?? 0);
    due.push({ key: `quests ${today}`, tag: "quests", url: "/quests", title: "Your quests are waiting", body: `${left} more ${left === 1 ? "quest" : "quests"} and today counts for your streak. On a hard day, the minimum quest is enough.` });
  }
  const check = WATER.find(([at]) => isTime(at));
  if (r.water && check && canNudgeWater(hero.profile) && totalMl(day?.drinks) < waterGoal(day, hero) * check[1]) {
    due.push({ key: `water ${today} ${check[0]}`, tag: "water", url: "/log", title: "Time for some water", body: "A glass now keeps you on track. Already had one? Add it to your log." });
  }
  const fast = hero.fasting?.now;
  // One that ends at night waits for the morning. After a day it was surely forgotten.
  if (r.fast && fast && now - fast.start < 24 * HOUR) {
    const { done, over } = fastNow(fast, now);
    if (done) due.push({ key: `fast ${fast.start}`, tag: "fast", url: "/log/fasting", title: "Time to eat", body: over ? "Your fast is over. Have a proper meal, then tell FitQuest when you ate." : `You reached your ${fast.hours} hours. Have a proper meal.` });
  }
  return due.filter((p) => !sent.includes(p.key));
}

// Only the push services of real browsers, so the server can't be sent anywhere else.
const SERVICES = [/^web\.push\.apple\.com$/, /\.push\.apple\.com$/, /^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/];
export function goodEndpoint(text: string): boolean {
  try {
    const url = new URL(text);
    return url.protocol === "https:" && !url.port && !url.username && SERVICES.some((s) => s.test(url.hostname));
  } catch {
    return false;
  }
}
