import { round1, type Food } from "./foods";
import type { Progress } from "./game";
import type { Hero } from "./hero";
import { crossTarget, type QuestDay } from "./quests";

/** One thing eaten. Calories and protein are totals for all of its portions. */
export type Meal = {
  id: string;
  foodId: string;
  name: string;
  portion: string;
  qty: number;
  kcal: number;
  proteinG: number;
};

export const QTY = { min: 0.5, max: 10, step: 0.5 };
export const MAX_MEALS = 60;

export function mealOf(id: string, food: Food, qty: number): Meal {
  return {
    id,
    foodId: food.id,
    name: food.name,
    portion: food.portion,
    qty,
    kcal: Math.round(food.kcal * qty),
    proteinG: round1(food.proteinG * qty),
  };
}

/** Rounded so that decimals can't leave a target missed by 0.0001 g. */
export const totalsOf = (meals: Meal[] = []) => ({
  kcal: meals.reduce((sum, m) => sum + m.kcal, 0),
  proteinG: round1(meals.reduce((sum, m) => sum + m.proteinG, 0)),
});

/** The target shown in today's quest, even if the profile changed since. */
export const proteinGoal = (day: QuestDay | null, hero: Pick<Hero, "targets">) =>
  day?.quests.find((q) => q.id === "protein")?.goal ?? hero.targets.proteinG;

function withMeals(progress: Progress, day: QuestDay, meals: Meal[], goal: number) {
  return crossTarget(progress, { ...day, meals }, "protein", goal, totalsOf(day.meals).proteinG, totalsOf(meals).proteinG);
}

/** Returns null when this meal was already logged. */
export function addMeal(progress: Progress, day: QuestDay, meal: Meal, goal: number) {
  const meals = day.meals ?? [];
  if (meals.some((m) => m.id === meal.id)) return null;
  return withMeals(progress, day, [...meals, meal], goal);
}

/** Returns null when there is no such meal. */
export function removeMeal(progress: Progress, day: QuestDay, id: string, goal: number) {
  const meals = day.meals ?? [];
  if (!meals.some((m) => m.id === id)) return null;
  return withMeals(progress, day, meals.filter((m) => m.id !== id), goal);
}
