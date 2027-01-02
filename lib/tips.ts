import { z } from "zod";
import { answerNote, plainText } from "./coach";
import type { Hero } from "./hero";
import type { Message } from "./openrouter";
import { canNudgeWater } from "./reminders";
import type { Report } from "./report";
import { sleepText } from "./sleep";

/** What the AI says about a week: what went well, and one thing to try. Only its words come from the AI, never the numbers. */
export type Tips = { good: string; next: string };
/** How many weeks back tips can be asked for. Older weeks are over. */
export const TIPS_BACK = 1;
const MAX = 320;

type Person = Pick<Hero, "profile">;
const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;
const litres = (ml: number) => `${ml / 1000} L`;

/**
 * The only things the AI is told about a week, and the screen shows the owner these same lines. Totals only: never
 * weight, calories, foods, mood, notes, routes, clock times, the name or a health condition. Null when it is too early.
 */
export function tipFacts(r: Report, before: Report | null, { profile }: Person): string[] | null {
  if (!r.best) return null;
  // Someone with a doctor's limit on fluids or protein is never told to have more.
  const water = canNudgeWater(profile), protein = !profile.healthFlags.includes("kidney") && !profile.healthFlags.includes("eatingDisorder");
  const habits = r.habits.filter((h) => (h.id !== "water" || water) && (h.id !== "protein" || protein));
  const ranked = [...habits].sort((a, b) => b.hits / (b.of || 1) - a.hits / (a.of || 1));
  const best = ranked[0], weak = ranked.at(-1)!;
  return [
    `Daily quests cleared: ${r.score}%${before?.score != null ? `, the week before ${before.score}%` : ""}`,
    ...habits.map((h) => `${h.label}${h.id === "move" ? " (workout or stretching)" : ""}: cleared on ${h.hits} of ${days(h.of)}`),
    `Workouts: ${r.workouts} of ${r.planned} planned${r.minutes ? `, ${r.minutes} minutes in total` : ""}`,
    ...(r.active ? [`Other exercise: ${r.active} minutes`] : []),
    ...(water && r.water.ml !== null ? [`Water: ${litres(r.water.ml)} a day on average, goal ${litres(r.water.goal)}`] : []),
    ...(r.sleep.minutes !== null ? [`Sleep: ${sleepText(r.sleep.minutes)} a night on average, goal 7 h`] : []),
    ...(protein && r.food.proteinG !== null ? [`Protein: ${r.food.proteinG} g a day on average, goal ${r.food.proteinGoal} g`] : []),
    ...(best.hits ? [`Strongest habit: ${best.label}`] : []),
    weak.hits < weak.of ? `Habit to work on: ${weak.label}` : "Habit to work on: none, every quest was cleared. Keep the same rhythm",
  ];
}

const SYSTEM = `You write two short notes for the weekly report of FitQuest, a fitness app that plays like an RPG. The reader is an adult in the Philippines who is building healthy habits slowly.

You get a list of facts that the app worked out. Use only those facts.
- "good": what went well this week, with one real number from the list. Warm, never exaggerated. In a hard week, praise the smallest real thing.
- "next": one small thing to try over the coming days for the "Habit to work on". Make it concrete: when and where in a normal day to do it. It must be easy enough for a busy, tired day.

Rules:
- One or two short sentences each, in plain English, talking to "you". No lists, no markdown, no emoji.
- Never do your own math, and never write a number about the week that isn't in the list.
- Never mention calories, body weight, fasting, skipping meals, pills, supplements or medicine, and never suggest training harder, longer or more to make up for missed days.
- Never blame, shame or guess why something was missed. A day without an entry may just not have been logged.
- Reply with JSON only: {"good":"...","next":"..."}`;

export const tipsMessages = (facts: string[], over: boolean): Message[] => [
  { role: "system", content: SYSTEM },
  { role: "user", content: `${over ? "The week is over." : "The week is still going."}\n${facts.map((f) => `- ${f}`).join("\n")}` },
];

const text = { type: "string" };
export const TIPS_FORMAT = {
  type: "json_schema",
  json_schema: { name: "tips", strict: true, schema: { type: "object", additionalProperties: false, required: ["good", "next"], properties: { good: text, next: text } } },
};

const tipsSchema = z.object({ good: z.string(), next: z.string() });
const note = z.string().trim().min(10).max(MAX);
const OFF_LIMITS = /calorie|\bk?cals?\b|\bkgs?\b|\bkilos?\b|\bpounds?\b|\blbs?\b|(lose|losing|lost|gain\w*|body|your) weight\b|weight[- ]?loss|\bfasting\b|\bfasts?\b(?= for|\s*\d)|skip(ping)? (a |your |any )?(meals?|breakfast|lunch|dinner|rice)|\bpills?\b|supplement|medicine|medication|laxative|diuretic|detox|make up for|https?:|www\./i;
const PUSHY = /\b(harder|heavier|faster|intens\w+|hiit|sprint\w*|max(imum)?|push yourself|no excuses|double)\b/i;
const numbersIn = (t: string) => t.replace(/(\d),(?=\d{3})/g, "$1").match(/\d+(\.\d+)?/g)?.map(Number) ?? [];

/** Reads a model's answer. Null when it can't be used, also when it breaks a rule or makes a number up. */
export function readTips(answer: string, facts: string[], hero: Pick<Hero, "profile" | "targets">): Tips | null {
  let parsed;
  try {
    const body = plainText(answer);
    parsed = tipsSchema.safeParse(JSON.parse(body.slice(body.indexOf("{"), body.lastIndexOf("}") + 1)));
  } catch {
    return null;
  }
  if (!parsed.success) return null;
  const good = note.safeParse(plainText(parsed.data.good).replace(/\s+/g, " ")), next = note.safeParse(plainText(parsed.data.next).replace(/\s+/g, " "));
  if (!good.success || !next.success) return null;
  const all = `${good.data} ${next.data}`;
  if (OFF_LIMITS.test(all) || (hero.profile.healthFlags.length && PUSHY.test(all)) || answerNote(all, hero)) return null;
  if (!canNudgeWater(hero.profile) && /\b(water|drink\w*|fluids?|hydrat\w*)\b/i.test(all)) return null;
  const known = new Set(facts.flatMap(numbersIn));
  // What went well is only facts. A suggestion may say "10 minutes" or "a 500 ml bottle".
  if (!numbersIn(good.data).every((n) => known.has(n)) || !numbersIn(next.data).every((n) => known.has(n) || n <= 30 || n === 250 || n === 500)) return null;
  return { good: good.data, next: next.data };
}

/** Kept on this phone only. `facts` tells whether the week has changed since. */
export type SavedTips = Tips & { facts: string };
export const savedTipsSchema = z.record(z.string(), z.object({ good: z.string(), next: z.string(), facts: z.string() }));
