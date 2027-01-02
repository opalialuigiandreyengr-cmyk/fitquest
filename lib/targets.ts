import { ageOn } from "./date";
import type { Profile } from "./profile";

export type Targets = {
  mode: "lose" | "maintain" | "gain";
  bmi: number;
  maintenanceKcal: number;
  kcal: number;
  proteinG: number;
  waterMl: number;
  steps: number;
  weeklyChangeKg: number;
  weeksToGoal: number | null;
  seeDoctor: boolean;
};

const ACTIVITY_FACTOR = { sedentary: 1.2, light: 1.375, moderate: 1.55, high: 1.725 };
const STEP_TARGET = { sedentary: 5000, light: 6500, moderate: 8000, high: 10000 };
const KCAL_PER_KG = 7700;

// Safety limits. Nothing in the app, including the AI coach, may go past these.
export const KCAL_FLOOR = { male: 1500, female: 1200 };
export const MAX_DEFICIT_KCAL = 750;
export const MAX_WEEKLY_LOSS = 0.0075; // share of body weight

const roundTo = (n: number, step: number) => Math.round(n / step) * step;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** What the two weights alone say. */
export function weightMode({ weightKg, goalWeightKg }: Pick<Profile, "weightKg" | "goalWeightKg">): Targets["mode"] {
  const gap = goalWeightKg - weightKg;
  // Dipping a little below the goal after reaching it means "hold", not "gain it back".
  return gap > -0.5 && gap <= goalWeightKg * 0.03 ? "maintain" : gap < 0 ? "lose" : "gain";
}

/** Whether someone should be losing, keeping or gaining weight. */
export function modeOf(p: Pick<Profile, "weightKg" | "goalWeightKg" | "healthFlags" | "goal">): Targets["mode"] {
  // A calorie deficit isn't appropriate here without a professional's guidance.
  if (p.healthFlags.includes("pregnant") || p.healthFlags.includes("eatingDisorder")) return "maintain";
  // Staying fit never chases a number. Losing a few kilos isn't something to eat back.
  return p.goal === "fit" ? "maintain" : weightMode(p);
}

/** Daily targets from Mifflin-St Jeor energy needs. Estimates, not medical advice. */
export function computeTargets(p: Profile, day: string): Targets {
  const meters = p.heightCm / 100;
  const bmr =
    10 * p.weightKg + 6.25 * p.heightCm - 5 * ageOn(p.birthDate, day) + (p.sex === "male" ? 5 : -161);
  const maintenance = bmr * ACTIVITY_FACTOR[p.activity];

  const mode = modeOf(p);

  let kcal = maintenance;
  if (mode === "lose") {
    const deficit = Math.min(
      maintenance * 0.2,
      MAX_DEFICIT_KCAL,
      (p.weightKg * MAX_WEEKLY_LOSS * KCAL_PER_KG) / 7,
    );
    // The floor never pushes someone above maintenance.
    kcal = Math.min(maintenance, Math.max(KCAL_FLOOR[p.sex], maintenance - deficit));
  } else if (mode === "gain") {
    kcal = maintenance + 250;
  }

  const weekly = ((kcal - maintenance) * 7) / KCAL_PER_KG;
  const moving = Math.abs(weekly) >= 0.05;

  // Above BMI 27, scale protein to a leaner reference weight so it stays realistic.
  const proteinWeight = Math.min(p.weightKg, 27 * meters ** 2);
  // Extra protein can be harmful with kidney disease, so stay at the general guideline.
  const proteinPerKg = p.healthFlags.includes("kidney") ? 0.8 : 1.6;

  // Heart and kidney conditions often come with fluid limits.
  const maxWaterMl = p.healthFlags.some((f) => f === "heart" || f === "kidney") ? 2000 : 3500;

  return {
    mode,
    bmi: Math.round((p.weightKg / meters ** 2) * 10) / 10,
    maintenanceKcal: roundTo(maintenance, 10),
    kcal: mode === "lose" ? Math.ceil(kcal / 10) * 10 : roundTo(kcal, 10),
    proteinG: roundTo(proteinWeight * proteinPerKg, 5),
    waterMl: roundTo(clamp(p.weightKg * 35, 2000, maxWaterMl), 100),
    steps: STEP_TARGET[p.activity],
    weeklyChangeKg: moving ? Math.round(weekly * 100) / 100 : 0,
    weeksToGoal: moving && mode !== "maintain" ? Math.ceil((p.goalWeightKg - p.weightKg) / weekly) : null,
    seeDoctor: p.healthFlags.length > 0,
  };
}
