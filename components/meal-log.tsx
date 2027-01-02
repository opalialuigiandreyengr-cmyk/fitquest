"use client";

import { useState } from "react";
import { proteinGoal, totalsOf, type Meal } from "@/lib/meals";
import { FeastBowl } from "./art/feast-bowl";
import { FoodPicker } from "./food-picker";
import { DayLoading, useGame } from "./game";
import { Icon } from "./icons";
import { ErrorText, Panel, PanelTitle } from "./ui";

const number = new Intl.NumberFormat("en-PH");

export function MealLog() {
  const { hero, saved, removeMeal } = useGame();
  // A number for each window, so one that is still closing can't close the next.
  const [picking, setPicking] = useState(0);
  const [removing, setRemoving] = useState<string>();
  const [error, setError] = useState("");
  const [news, setNews] = useState("");

  if (saved === undefined) return <DayLoading />;

  const flags = hero.profile.healthFlags;
  const meals = saved?.meals ?? [];
  const total = totalsOf(meals);
  const goal = { kcal: hero.targets.kcal, proteinG: proteinGoal(saved, hero) };
  const kcalLeft = goal.kcal - total.kcal;
  const proteinLeft = Math.round((goal.proteinG - total.proteinG) * 10) / 10;

  async function remove(meal: Meal) {
    setError("");
    setNews("");
    setRemoving(meal.id);
    try {
      await removeMeal(meal.id);
      setNews(`Removed ${meal.name}.`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setRemoving(undefined);
    }
  }

  return (
    <>
      <Panel className="space-y-4">
        <PanelTitle icon="food">Meals</PanelTitle>

        <div className="flex items-center gap-4">
          <FeastBowl kcal={total.kcal / goal.kcal} protein={total.proteinG / goal.proteinG} className="w-38 shrink-0" />
          <dl className="min-w-0 space-y-3">
            <div>
              <dt className="flex items-center gap-1.5 text-mist"><Icon name="calories" className="size-5 text-glow" />Calories</dt>
              <dd className="font-display text-3xl leading-tight font-bold tabular-nums">{number.format(total.kcal)}</dd>
              <dd className="text-base text-mist">of {number.format(goal.kcal)} kcal</dd>
            </div>
            <div>
              <dt className="flex items-center gap-1.5 text-mist"><Icon name="protein" className={`size-5 ${proteinLeft > 0 ? "text-[#b3a0ff]" : "text-gold"}`} />Protein</dt>
              <dd className="font-display text-3xl leading-tight font-bold tabular-nums">{number.format(total.proteinG)} <span className="text-lg text-mist">g</span></dd>
              <dd className="text-base text-mist">of {number.format(goal.proteinG)} g</dd>
            </div>
          </dl>
        </div>

        <div role="status" className="space-y-1">
          <p className={proteinLeft > 0 ? "" : "text-gold"}>
            {proteinLeft > 0 ? `${number.format(proteinLeft)} g of protein to go.` : "Protein target reached! Protein quest cleared."}
          </p>
          {proteinLeft <= 0 && flags.includes("kidney") && (
            <p className="text-base text-mist">With a kidney condition, ask your doctor before eating more protein than this.</p>
          )}
          <p className="text-base text-mist">
            {flags.includes("eatingDisorder")
              ? "Logging food is optional. Skip it whenever it doesn't feel good."
              : kcalLeft >= 0
                ? `${number.format(kcalLeft)} kcal left in today's target.`
                : `${number.format(-kcalLeft)} kcal past today's target. That's okay, no XP is lost. Don't skip meals to make up for it.`}
          </p>
        </div>

        <button type="button" className="btn btn-primary w-full" onClick={() => { setNews(""); setError(""); setPicking((n) => Math.abs(n) + 1); }}>
          <Icon name="add" className="size-5" />Add food
        </button>

        {meals.length > 0 ? (
          <ul aria-label="Eaten today" className="divide-y divide-line border-y border-line">
            {meals.map((m) => (
              <li key={m.id} className="flex items-center gap-2 py-2">
                <div className="min-w-0 flex-1">
                  <p className="font-medium break-words">{m.name}{m.qty !== 1 && <span className="text-mist"> × {m.qty}</span>}</p>
                  <p className="text-base leading-snug text-mist tabular-nums">{number.format(m.kcal)} kcal, {number.format(m.proteinG)} g protein</p>
                </div>
                <button
                  type="button"
                  className="grid size-11 shrink-0 cursor-pointer place-items-center text-mist hover:text-ice disabled:opacity-40"
                  aria-label={`Remove ${m.name}`}
                  disabled={removing !== undefined}
                  onClick={() => remove(m)}
                >
                  <Icon name="close" className="size-5" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-base text-mist">Nothing logged yet today.</p>
        )}
        <p role="status" className="sr-only">{news}</p>
        <ErrorText>{error}</ErrorText>
      </Panel>
      {picking > 0 && <FoodPicker key={picking} onClose={() => setPicking((n) => (n === picking ? -n : n))} />}
    </>
  );
}
