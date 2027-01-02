import { z } from "zod";
import { ageOn, today } from "./date";
import { weightMode } from "./targets";

export const PATHS = {
  vanguard: { label: "Vanguard", hint: "Strength first. Lift, push, carry." },
  ranger: { label: "Ranger", hint: "Endurance first. Walk, run, move." },
  sentinel: { label: "Sentinel", hint: "Balanced. A bit of everything." },
} as const;

export const GOALS = {
  lose: { label: "Lose weight", hint: "Eat a little less, move more, and keep your muscle." },
  muscle: { label: "Gain muscle", hint: "Strength training first, with enough food and protein." },
  fit: { label: "Stay fit", hint: "Keep your weight and build healthy habits." },
} as const;
export type Goal = keyof typeof GOALS;

export const SEXES = { male: "Male", female: "Female" } as const;

export const ACTIVITY = {
  sedentary: { label: "Mostly sitting", hint: "Desk work, little walking" },
  light: { label: "Lightly active", hint: "On your feet some of the day" },
  moderate: { label: "Active", hint: "Exercise 3 to 5 days a week" },
  high: { label: "Very active", hint: "Hard exercise or physical work most days" },
} as const;

export const EXPERIENCE = {
  new: { label: "New", hint: "Starting or restarting" },
  some: { label: "Some", hint: "Trained on and off" },
  regular: { label: "Regular", hint: "Training for 6 months or more" },
} as const;

export const EQUIPMENT = {
  dumbbells: "Dumbbells",
  bands: "Resistance bands",
  bench: "Bench",
  pullup: "Pull-up bar",
  cardio: "Treadmill or bike",
  gym: "Full gym",
} as const;

export const DAYS = {
  mon: "Mon", tue: "Tue", wed: "Wed", thu: "Thu", fri: "Fri", sat: "Sat", sun: "Sun",
} as const;

export const DIETS = {
  none: "No restriction",
  halal: "Halal",
  vegetarian: "Vegetarian",
  vegan: "Vegan",
  pescatarian: "Pescatarian",
  lowcarb: "Low carb",
} as const;

export const HEALTH_FLAGS = {
  pregnant: "Pregnant or breastfeeding",
  eatingDisorder: "Past or current eating disorder",
  heart: "Heart condition, chest pain or high blood pressure",
  diabetes: "Diabetes, or medicine that affects blood sugar",
  kidney: "Kidney condition",
} as const;

const keys = <T extends Record<string, unknown>>(o: T) =>
  Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];
const pick = <T extends Record<string, unknown>>(o: T, message: string) =>
  z.enum(keys(o), { error: message });
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a time.");

export const MIN_HEALTHY_BMI = 18.5;

const identity = {
  heroName: z.string().trim().min(2, "Use at least 2 characters.").max(24, "Keep it under 25 characters."),
  path: pick(PATHS, "Choose a path."),
};

const body = {
  birthDate: z.iso.date("Enter your birth date.").superRefine((value, ctx) => {
    const age = ageOn(value, today());
    if (age < 18) ctx.addIssue({ code: "custom", message: "FitQuest is for adults, 18 and over." });
    if (age > 100) ctx.addIssue({ code: "custom", message: "Check the birth year." });
  }),
  sex: pick(SEXES, "Choose one. The calorie formula needs it."),
  heightCm: z.coerce.number("Enter your height.").min(120, "Enter a height from 120 to 230 cm.").max(230, "Enter a height from 120 to 230 cm."),
  weightKg: z.coerce.number("Enter your weight.").min(35, "Enter a weight from 35 to 350 kg.").max(350, "Enter a weight from 35 to 350 kg."),
  goalWeightKg: z.coerce.number("Enter a goal weight.").min(35, "Enter a weight from 35 to 350 kg.").max(350, "Enter a weight from 35 to 350 kg."),
};

const goal = pick(GOALS, "Choose your main goal.");

const training = {
  activity: pick(ACTIVITY, "Choose your usual day."),
  experience: pick(EXPERIENCE, "Choose your experience."),
  equipment: z.array(z.enum(keys(EQUIPMENT))).max(10),
  trainingDays: z.array(z.enum(keys(DAYS))).min(1, "Pick at least one day.").max(7),
  sessionMinutes: z.coerce.number("Choose a length.").int().min(10, "Choose at least 10 minutes.").max(120, "Choose at most 120 minutes."),
  injuries: z.string().trim().max(300, "Keep it under 300 characters."),
};

const lifestyle = {
  diet: pick(DIETS, "Choose one."),
  allergies: z.string().trim().max(300, "Keep it under 300 characters."),
  sleepTime: time,
  wakeTime: time,
};

const health = { healthFlags: z.array(z.enum(keys(HEALTH_FLAGS))).max(10) };

/** The lowest goal weight that is still in the healthy range, rounded up to 0.1 kg. */
export function minHealthyWeight(heightCm: number): number {
  return Math.ceil(MIN_HEALTHY_BMI * (heightCm / 100) ** 2 * 10) / 10;
}

type GoalCheck = { heightCm: number; weightKg: number; goalWeightKg: number; goal?: Goal; healthFlags: readonly string[] };

/**
 * Says what is wrong when the goal and the goal weight don't match. With `fresh`, for a goal being set now,
 * a goal that is already reached, or far from the weight to keep, is wrong too.
 */
export function goalMismatch(v: Pick<GoalCheck, "weightKg" | "goalWeightKg" | "goal">, fresh = false): string | null {
  if (v.goal === "lose" && (weightMode(v) === "gain" || (fresh && v.goalWeightKg >= v.weightKg))) {
    return `To lose weight, pick a goal below ${v.weightKg} kg.`;
  }
  if (fresh && v.goal === "fit" && weightMode(v) !== "maintain") {
    return `To stay at your weight, pick a goal close to ${v.weightKg} kg, or choose another main goal.`;
  }
  return null;
}

function checkGoal(v: GoalCheck, ctx: z.RefinementCtx) {
  const min = minHealthyWeight(v.heightCm);
  if (v.goal === "lose" && v.weightKg < min) {
    ctx.addIssue({ code: "custom", path: ["goal"], message: "You are already below the healthy range for your height, so losing more isn't safe. Choose Gain muscle." });
    return;
  }
  if (v.goalWeightKg < min) {
    ctx.addIssue({
      code: "custom",
      path: ["goalWeightKg"],
      message: `For your height, a healthy goal is ${min} kg or more.`,
    });
    return;
  }
  // Pregnancy moves the scale by itself, so a mismatch there is not a mistake.
  const mismatch = v.healthFlags.includes("pregnant") ? null : goalMismatch(v);
  if (mismatch) ctx.addIssue({ code: "custom", path: ["goalWeightKg"], message: mismatch });
}

export const STEP_SCHEMAS = [
  z.object(identity),
  z.object({ ...body, goal, ...health }).superRefine(checkGoal),
  z.object(training),
  z.object(lifestyle),
  z.object(health),
] as const;

export const profileSchema = z
  // Heroes made before goals could be chosen have none. Read it through goalOf in lib/body.ts.
  .object({ ...identity, ...body, goal: goal.optional(), ...training, ...lifestyle, ...health })
  .superRefine(checkGoal);

export type Profile = z.infer<typeof profileSchema>;
