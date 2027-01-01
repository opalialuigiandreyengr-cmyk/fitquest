import type { Targets } from "@/lib/targets";

const number = new Intl.NumberFormat("en-PH");

export function TargetList({ targets: t }: { targets: Targets }) {
  const items = [
    ["Calories", number.format(t.kcal), "kcal"],
    ["Protein", number.format(t.proteinG), "g"],
    ["Water", number.format(t.waterMl / 1000), "L"],
    ["Steps", number.format(t.steps), ""],
  ];
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
      {items.map(([label, value, unit]) => (
        <div key={label}>
          <dt className="text-mist">{label}</dt>
          <dd className="font-display text-3xl font-semibold tabular-nums">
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
    <p className="border-l-2 border-gold pl-3 text-base">
      Based on your health answers, talk to a doctor before you start and show them these targets.
    </p>
  );
}
