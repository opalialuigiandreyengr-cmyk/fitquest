"use client";

import Link from "next/link";
import { goalOf, trainingStyle } from "@/lib/body";
import { weightMode } from "@/lib/targets";
import { GOALS } from "@/lib/profile";
import { useGame } from "./game";
import { GOAL_ICONS } from "./goal-fields";
import { Icon } from "./icons";
import { Panel, PanelTitle } from "./ui";

const TRAINING = {
  lose: "More moving and shorter rests, with strength moves to protect your muscle.",
  maintain: "A balanced mix that follows your path.",
  gain: "Strength first, with more sets and longer rests.",
};
const number = new Intl.NumberFormat("en-PH");

/** What the hero is working toward, and what that changes in the app. */
export function GoalPanel() {
  const { profile: p, targets: t } = useGame().hero;
  const goal = goalOf(p);
  const gap = Math.round(Math.abs(p.goalWeightKg - p.weightKg) * 10) / 10;
  const diff = Math.abs(t.maintenanceKcal - t.kcal);
  const food = t.mode === "maintain" || diff < 10 ? "about what your body uses, to keep your weight steady."
    : `about ${number.format(diff)} ${t.mode === "lose" ? "less" : "more"} than your body uses.`;

  return (
    <Panel className="space-y-4">
      <PanelTitle icon="flag">My goal</PanelTitle>
      <div className="flex items-center gap-4">
        <span className="goal-plate"><Icon name={GOAL_ICONS[goal]} className="size-8" /></span>
        <div className="min-w-0">
          <p className="font-display text-3xl leading-tight font-bold">{GOALS[goal].label}</p>
          <p className="text-mist tabular-nums">
            {t.mode === "maintain" ? `Keep close to ${p.goalWeightKg} kg` : `${p.weightKg} kg now, ${p.goalWeightKg} kg goal, ${gap} kg to go`}
          </p>
        </div>
      </div>
      <ul className="space-y-2">
        <li className="flex gap-3"><Icon name="food" className="size-6 shrink-0 text-glow" /><span><strong className="font-medium">Food:</strong> {number.format(t.kcal)} kcal a day, {food}</span></li>
        <li className="flex gap-3"><Icon name="train" className="size-6 shrink-0 text-glow" /><span><strong className="font-medium">Training:</strong> {p.healthFlags.length ? "Gentle moves only, because of your health answers." : TRAINING[trainingStyle(p)]}</span></li>
      </ul>
      {goal === "fit" && weightMode(p) !== "maintain" && <p className="text-gold">Your weight has moved {gap} kg from the one you chose. Happy with that, or is it time for a new goal?</p>}
      {!p.goal && <p className="text-gold">We guessed this from your goal weight. Is it right?</p>}
      <Link href="/hero/goal" transitionTypes={["push"]} className={`btn w-full ${p.goal ? "" : "btn-primary"}`}>{p.goal ? "Change goal" : "Choose my goal"}</Link>
    </Panel>
  );
}
