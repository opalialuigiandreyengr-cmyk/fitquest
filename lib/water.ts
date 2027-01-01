import type { Progress } from "./game";
import type { Hero } from "./hero";
import { crossTarget, type QuestDay } from "./quests";

export type Drink = { id: string; ml: number };

export const DRINK_LIMITS = { min: 50, max: 1500 };
/** Drinking far past the target can be dangerous, so the log stops here. */
export const DAILY_LIMIT_ML = 6000;

export const totalMl = (drinks: Drink[] = []) => drinks.reduce((sum, d) => sum + d.ml, 0);

/** The target shown in today's quest, even if the profile changed since. */
export const waterGoal = (day: QuestDay | null, hero: Pick<Hero, "targets">) =>
  day?.quests.find((q) => q.id === "water")?.goal ?? hero.targets.waterMl;

function withDrinks(progress: Progress, day: QuestDay, drinks: Drink[], goal: number) {
  return crossTarget(progress, { ...day, drinks }, "water", goal, totalMl(day.drinks), totalMl(drinks));
}

/** Returns null when this drink was already logged. */
export function addDrink(progress: Progress, day: QuestDay, drink: Drink, goal: number) {
  const drinks = day.drinks ?? [];
  if (drinks.some((d) => d.id === drink.id)) return null;
  return withDrinks(progress, day, [...drinks, drink], goal);
}

/** Returns null when there is no such drink. */
export function removeDrink(progress: Progress, day: QuestDay, id: string, goal: number) {
  const drinks = day.drinks ?? [];
  if (!drinks.some((d) => d.id === id)) return null;
  return withDrinks(progress, day, drinks.filter((d) => d.id !== id), goal);
}
