import type { Targets } from "@/lib/targets";
import { Icon, type IconName } from "./icons";

const number = new Intl.NumberFormat("en-PH");

export function TargetList({ targets: t }: { targets: Targets }) {
  const items: [IconName, string, string, string][] = [
    ["calories", "Calories", number.format(t.kcal), "kcal"],
    ["protein", "Protein", number.format(t.proteinG), "g"],
    ["water", "Water", number.format(t.waterMl / 1000), "L"],
    ["steps", "Steps", number.format(t.steps), ""],
  ];
  return (
    <dl className="grid grid-cols-2 gap-2">
      {items.map(([icon, label, value, unit]) => (
        <div key={label} className="readout">
          <dt className="flex items-center gap-2 text-mist"><Icon name={icon} className="size-5 text-glow" />{label}</dt>
          <dd className="mt-1 font-display text-3xl font-semibold tabular-nums">
            {value} {unit && <span className="text-lg text-mist">{unit}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function paceText(t: Targets): string {
  if (t.mode === "maintain") return "Your calories are set to keep your weight steady.";
  if (!t.weeksToGoal) {
    return "Your calorie target is already at the safe minimum, so movement quests will do most of the work.";
  }
  const verb = t.mode === "lose" ? "losing" : "gaining";
  return `Estimated pace: ${verb} about ${Math.abs(t.weeklyChangeKg)} kg a week, reaching your goal in around ${t.weeksToGoal} weeks.`;
}

export function DoctorNote() {
  return (
    <p className="flex gap-3 text-base">
      <Icon name="warning" className="size-6 text-gold" />
      Based on your health answers, talk to a doctor before you start and show them these targets.
    </p>
  );
}
