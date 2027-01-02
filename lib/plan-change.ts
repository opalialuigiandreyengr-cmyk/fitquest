import { z } from "zod";
import { DAYS, type Profile } from "./profile";

/** A change to when and how long someone trains. The coach can offer one, and only the person's tap saves it. */
export type PlanChange = { days?: TrainingDay[]; minutes?: number };
type TrainingDay = Profile["trainingDays"][number];

const WEEK = Object.keys(DAYS) as [TrainingDay, ...TrainingDay[]];
/** Narrower than the profile allows, because these come from an AI. At least one rest day stays. */
export const PLAN_LIMITS = { days: 6, min: 10, max: 60 };

const inOrder = (days: readonly TrainingDay[]) => WEEK.filter((d) => days.includes(d));
/** For saving. Taking a change back may restore anything the profile allows. */
export const planChangeSchema = z
  .object({ days: z.array(z.enum(WEEK)).min(1).max(7).transform(inOrder).optional(), minutes: z.int().min(10).max(120).optional() })
  .refine((c) => c.days || c.minutes);

const NAMES: [RegExp, TrainingDay][] = [
  [/^(mon(day)?s?|lunes)$/, "mon"], [/^(tues?(day)?s?|martes)$/, "tue"], [/^(wed(nesday)?s?|miyerkules)$/, "wed"], [/^(thu(rs?)?(day)?s?|huwebes)$/, "thu"],
  [/^(fri(day)?s?|biyernes)$/, "fri"], [/^(sat(urday)?s?|sabado)$/, "sat"], [/^(sun(day)?s?|linggo)$/, "sun"],
];
/** Reads days as an AI writes them. Null when a word isn't a day, since a guess could drop one. */
export function readDays(text: string): TrainingDay[] | null {
  const words = text.toLowerCase().split(/[^a-z]+/).filter((w) => w && w !== "and" && w !== "at");
  const days = words.map((w) => NAMES.find(([name]) => name.test(w))?.[1]);
  if (!days.length || days.includes(undefined)) return null;
  const list = inOrder(days as TrainingDay[]);
  return list.length <= PLAN_LIMITS.days ? list : null;
}
export function readMinutes(text: string): number | null {
  const found = /^(\d{1,3})\s*(m|mins?|minutes?)?$/i.exec(text.trim());
  const minutes = found ? Math.round(Number(found[1]) / 5) * 5 : 0;
  return minutes >= PLAN_LIMITS.min && minutes <= PLAN_LIMITS.max ? minutes : null;
}

export const daysText = (days: readonly TrainingDay[]) => inOrder(days).map((d) => DAYS[d]).join(", ");

type Now = Pick<Profile, "trainingDays" | "sessionMinutes" | "healthFlags">;
export const planNow = (p: Now): Required<PlanChange> => ({ days: inOrder(p.trainingDays), minutes: p.sessionMinutes });

/** What would really change, or why it can't be offered. */
export function checkPlan(change: PlanChange, p: Now): { change: PlanChange } | { no: "same" | "doctor" } {
  const now = planNow(p);
  const days = change.days && change.days.join() !== now.days.join() ? change.days : undefined;
  const minutes = change.minutes !== now.minutes ? change.minutes : undefined;
  if (!days && !minutes) return { no: "same" };
  // More training with a health condition is a doctor's call, never an AI's. Less, or other days, is fine.
  const week = (days ?? now.days).length * (minutes ?? now.minutes);
  if (p.healthFlags.length && (week > now.days.length * now.minutes || (minutes ?? 0) > now.minutes || (days?.length ?? 0) > now.days.length)) return { no: "doctor" };
  return { change: { ...(days && { days }), ...(minutes && { minutes }) } };
}
