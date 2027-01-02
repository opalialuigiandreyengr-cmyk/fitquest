import { healthyWeights, showsBmi } from "@/lib/body";
import { GOALS, type Profile } from "@/lib/profile";
import { weightMode } from "@/lib/targets";
import type { IconName } from "./icons";
import { Choices, Field } from "./ui";

export const GOAL_ICONS: Record<keyof typeof GOALS, IconName> = { lose: "calories", muscle: "train", fit: "health" };
const OPTIONS = Object.fromEntries(Object.entries(GOALS).map(([id, goal]) => [id, { ...goal, icon: GOAL_ICONS[id as keyof typeof GOALS] }]));

type Value = { goal: string; goalWeightKg: string; weightKg: string; heightCm: string; healthFlags: string[] };
const num = (text: string) => Number(text.trim().replace(",", ".")) || 0;
const kgText = (kg: number) => String(Math.round(kg * 10) / 10);

/** Main goal and goal weight, with the healthy weights for this height as a guide. */
export function GoalFields({ value, errors, onChange }: {
  value: Value;
  errors: Record<string, string>;
  onChange: (change: { goal?: string; goalWeightKg?: string }) => void;
}) {
  const weight = num(value.weightKg), height = num(value.heightCm), target = num(value.goalWeightKg);
  const healthy = height >= 120 && height <= 230 ? healthyWeights(height) : null;
  const guide = healthy && showsBmi({ healthFlags: value.healthFlags as Profile["healthFlags"] });

  function pick(goal: string) {
    // Staying the same needs no second number, so fill it in.
    onChange(goal === "fit" && weight ? { goal, goalWeightKg: kgText(Math.max(weight, healthy?.min ?? 0)) } : { goal });
  }

  const tips = [
    guide && `Healthy for your height: ${healthy.min} to ${healthy.max} kg.`,
    guide && value.goal === "lose" && weight * 0.95 > healthy.max && `A good first goal is 5% less: ${kgText(weight * 0.95)} kg.`,
    value.goal === "muscle" && weight > 0 && target > 0 && weightMode({ weightKg: weight, goalWeightKg: target }) === "lose" && "That is below your weight now, so you will eat a little less while you train for muscle.",
  ].filter(Boolean);

  return (
    <>
      <Choices label="Your main goal" hint="This shapes your food targets and workouts." options={OPTIONS} columns="grid-cols-1" value={value.goal} onChange={(v) => pick(v as string)} error={errors.goal} />
      <Field label={value.goal === "fit" ? "Weight to keep" : "Goal weight"} unit="kg" inputMode="decimal" autoComplete="off" hint={tips.join(" ") || undefined}
        value={value.goalWeightKg} onChange={(e) => onChange({ goalWeightKg: e.target.value })} error={errors.goalWeightKg} />
    </>
  );
}
