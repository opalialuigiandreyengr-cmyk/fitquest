import { z } from "zod";
import { ageOn, today } from "./date";

export const PATHS = {
  vanguard: { label: "Vanguard", hint: "Strength first. Lift, push, carry." },
  ranger: { label: "Ranger", hint: "Endurance first. Walk, run, move." },
  sentinel: { label: "Sentinel", hint: "Balanced. A bit of everything." },
} as const;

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

function checkGoal(v: { heightCm: number; goalWeightKg: number }, ctx: z.RefinementCtx) {
  const min = minHealthyWeight(v.heightCm);
  if (v.goalWeightKg < min) {
    ctx.addIssue({
      code: "custom",
      path: ["goalWeightKg"],
      message: `For your height, a healthy goal is ${min} kg or more.`,
    });
  }
}

export const STEP_SCHEMAS = [
  z.object(identity),
  z.object(body).superRefine(checkGoal),
  z.object(training),
  z.object(lifestyle),
  z.object(health),
] as const;

export const profileSchema = z
  .object({ ...identity, ...body, ...training, ...lifestyle, ...health })
  .superRefine(checkGoal);

export type Profile = z.infer<typeof profileSchema>;
