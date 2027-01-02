"use client";

import { BMI_RANGES, bmiOf, healthyWeights, rangeOf, showsBmi, type BodyStatus as Status } from "@/lib/body";
import { useGame } from "./game";
import { Panel, PanelTitle } from "./ui";

const COLORS: Record<Status, string> = { under: "#7aa2ff", healthy: "#3fe0a5", over: "#ffc348", obese: "#ff8095" };
const LOW = 15, HIGH = 35, R = 104, CX = 140, CY = 128;
const at = (bmi: number, r: number) => {
  const turn = Math.PI * (1 - (Math.min(HIGH, Math.max(LOW, bmi)) - LOW) / (HIGH - LOW));
  return [CX + Math.cos(turn) * r, CY - Math.sin(turn) * r].map((n) => n.toFixed(1)).join(" ");
};
const arc = (from: number, to: number, r: number, sweep = 1) => `${r} ${r} 0 0 ${sweep} ${at(to, r)}`;
const wedge = (from: number, to: number) => `M${at(from, R + 15)}A${arc(from, to, R + 15)}L${at(to, R - 15)}A${arc(to, from, R - 15, 0)}Z`;
const angle = (bmi: number) => (180 * (Math.min(HIGH, Math.max(LOW, bmi)) - LOW)) / (HIGH - LOW);

/** A dial from low to high, with the healthy part marked. */
function Dial({ bmi, goal }: { bmi: number; goal: number }) {
  const now = rangeOf(bmi);
  return (
    <svg viewBox="0 0 280 150" role="img" aria-label={`BMI ${bmi.toFixed(1)}, ${now.label.toLowerCase()}. Your goal weight is BMI ${goal.toFixed(1)}.`} className="mx-auto w-full max-w-xs overflow-visible">
      {BMI_RANGES.map((r, i) => (
        <path key={r.id} d={wedge(Math.max(LOW, r.from), BMI_RANGES[i + 1]?.from ?? HIGH)} fill={COLORS[r.id]} fillOpacity={r === now ? 1 : 0.42} stroke="var(--x070a1e)" strokeWidth="3" strokeLinejoin="round" />
      ))}
      {BMI_RANGES.slice(1).map((r) => {
        const [x, y] = at(r.from, R + 27).split(" ");
        return <text key={r.id} x={x} y={Number(y) + 4} textAnchor="middle" fontSize="13" fill="var(--xa9bfe3)">{r.from}</text>;
      })}
      {/* The goal weight, when it is somewhere else */}
      {goal !== bmi && <g transform={`rotate(${angle(goal)} ${CX} ${CY})`}><path d={`M${CX - R + 19} ${CY}l13 -8v16Z`} fill="#ffc348" stroke="var(--x070a1e)" strokeWidth="2" strokeLinejoin="round" /></g>}
      <g className="dial-needle" style={{ transform: `rotate(${angle(bmi)}deg)`, transformOrigin: `${CX}px ${CY}px` }}>
        <path d={`M${CX - R - 21} ${CY}l22 -11 9 11 -9 11Z`} fill="#fff" stroke="var(--x070a1e)" strokeWidth="3" strokeLinejoin="round" />
      </g>
      <text x={CX} y={CY - 16} textAnchor="middle" fontSize="46" fontWeight="700" fill="var(--xe3f3ff)" className="font-display">{bmi.toFixed(1)}</text>
      <text x={CX} y={CY + 6} textAnchor="middle" fontSize="15" fill="var(--xa9bfe3)">BMI</text>
    </svg>
  );
}

const ADVICE: Record<Status, string> = {
  under: "Eating enough comes first. If you didn't plan this, or you feel unwell, see a doctor.",
  healthy: "You are in the healthy range. Keep up your meals, movement and sleep.",
  over: "A little above the healthy range. Small, steady changes are enough.",
  obese: "Above the healthy range. You don't need to get there at once: losing even 5% already helps your health. A doctor can help too.",
};

/** BMI now, what it means, and the healthy weights for this height. */
export function BodyStatus({ kg, heightCm, goalKg }: { kg: number; heightCm: number; goalKg: number }) {
  const bmi = bmiOf(kg, heightCm), status = rangeOf(bmi), healthy = healthyWeights(heightCm), goal = bmiOf(goalKg, heightCm);
  return (
    <div className="space-y-4">
      <Dial bmi={bmi} goal={goal} />
      <div>
        <p className="text-center font-display text-2xl font-semibold" style={{ color: COLORS[status.id] }}>{status.label}</p>
        <p className="mt-1">{ADVICE[status.id]}</p>
      </div>
      <dl className="grid grid-cols-2 gap-2">
        <div className="readout"><dt className="text-base text-mist">You now</dt><dd className="font-display text-xl font-semibold tabular-nums">{kg} kg</dd></div>
        <div className="readout"><dt className="text-base text-mist">Healthy weight</dt><dd className="font-display text-xl font-semibold whitespace-nowrap tabular-nums">{healthy.min}<span aria-hidden>–</span><span className="sr-only"> to </span>{healthy.max} kg</dd></div>
      </dl>
      <details className="text-base text-mist">
        <summary className="min-h-11 cursor-pointer content-center text-glow">What is BMI?</summary>
        <p>BMI compares your weight with your height. We use the ranges for Asian adults, because health risks start earlier: healthy is 18.5 to 22.9, overweight 23 to 24.9, obesity 25 and up. The global chart calls up to 24.9 healthy and obesity 30 and up.</p>
        <p className="mt-2">It can't tell muscle from fat, so muscular people can score high and still be healthy. It is a guide, not a diagnosis.{goal !== bmi && ` The gold arrow is your goal weight, BMI ${goal.toFixed(1)}.`}</p>
      </details>
    </div>
  );
}

export function BodyStatusPanel() {
  const { profile: p } = useGame().hero;
  if (!showsBmi(p)) return null;
  return (
    <Panel className="space-y-4">
      <PanelTitle icon="scan">Body status</PanelTitle>
      <BodyStatus kg={p.weightKg} heightCm={p.heightCm} goalKg={p.goalWeightKg} />
    </Panel>
  );
}
