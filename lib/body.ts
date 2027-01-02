import { GOALS, minHealthyWeight, type Goal, type Profile } from "./profile";
import { modeOf, weightMode, type Targets } from "./targets";

/** Ranges for Asian adults, which are lower than the global chart (healthy up to 24.9, obesity from 30). */
export const BMI_RANGES = [
  { id: "under", label: "Underweight", from: 0 },
  { id: "healthy", label: "Healthy weight", from: 18.5 },
  { id: "over", label: "Overweight", from: 23 },
  { id: "obese", label: "Obesity range", from: 25 },
] as const;
export type BodyStatus = (typeof BMI_RANGES)[number]["id"];

export const bmiOf = (kg: number, heightCm: number) => Math.round((kg / (heightCm / 100) ** 2) * 10) / 10;
export const rangeOf = (bmi: number) => BMI_RANGES.findLast((r) => bmi >= r.from)!;

/** The weights that count as healthy for a height, in kg. */
export const healthyWeights = (heightCm: number) => ({
  min: minHealthyWeight(heightCm),
  max: Math.floor(22.949 * (heightCm / 100) ** 2 * 10) / 10,
});

/** BMI says little in pregnancy, and the number can do harm after an eating disorder, so neither sees it. */
export const showsBmi = (p: Pick<Profile, "healthFlags">) => !p.healthFlags.includes("pregnant") && !p.healthFlags.includes("eatingDisorder");

/** The chosen goal. Heroes from before goals could be chosen get the one their goal weight points to. */
export function goalOf(p: Pick<Profile, "goal" | "weightKg" | "goalWeightKg">): Goal {
  return p.goal ?? ({ lose: "lose", maintain: "fit", gain: "muscle" } as const)[weightMode(p)];
}
export const goalLabel = (p: Parameters<typeof goalOf>[0]) => GOALS[goalOf(p)].label;

/** How to train. Building muscle trains for muscle, whichever way the weight is going. */
export function trainingStyle(p: Pick<Profile, "goal" | "weightKg" | "goalWeightKg" | "healthFlags">): Targets["mode"] {
  if (p.healthFlags.length) return "maintain";
  return p.goal === "muscle" ? "gain" : modeOf(p);
}

/** How far a weight is along the way to the goal, 0 to 1. */
export function journeyOf(from: number, now: number, goal: number): number {
  return from === goal ? 1 : Math.min(1, Math.max(0, (from - now) / (from - goal)));
}
/** A new goal in the other direction starts its own journey. */
export const turnsAround = (from: number, now: number, goal: number) => now !== goal && Math.sign(goal - now) !== Math.sign(goal - from);
