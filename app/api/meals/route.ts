import { z } from "zod";
import { tooMuch } from "@/lib/changes";
import { changeToday } from "@/lib/day-server";
import { addRecent, foodSchema, isStarter } from "@/lib/foods";
import { addMeal, mealOf, proteinGoal, QTY, removeMeal } from "@/lib/meals";
import { fail, withCaller } from "@/lib/server";

const id = z.uuid();
const addSchema = z.object({
  day: z.string(), late: z.boolean().optional(),
  add: z.object({ id, food: foodSchema, qty: z.number().min(QTY.min).max(QTY.max).multipleOf(QTY.step) }),
});
const removeSchema = z.object({ day: z.string(), late: z.boolean().optional(), remove: id });

/** Logs or removes something eaten today. The meal's id makes retries safe. */
export function POST(req: Request) {
  return withCaller(req, async ({ uid, allowed }) => {
    if (!allowed) return fail(403, "This account isn't on the guest list yet.");
    const json = await req.json().catch(() => null);

    const removal = removeSchema.safeParse(json);
    if (removal.success) {
      return changeToday(uid, removal.data, (hero, day) =>
        removeMeal(hero.progress, day, removal.data.remove, proteinGoal(day, hero)),
      );
    }

    const parsed = addSchema.safeParse(json);
    if (!parsed.success) return fail(400, "That meal wasn't valid. Check the portions, calories and protein.");
    const { id: mealId, food, qty } = parsed.data.add;
    return changeToday(uid, parsed.data, (hero, day) => {
      const result = addMeal(hero.progress, day, mealOf(mealId, food, qty), proteinGoal(day, hero));
      const over = result && tooMuch(result.day);
      if (over) return fail(400, over);
      // One-off foods from an AI estimate can't be looked up again, so they don't become recents.
      const known = isStarter(food.id) || hero.foods?.some((f) => f.id === food.id);
      return result && known ? { ...result, hero: { recentFoods: addRecent(hero.recentFoods, food.id, qty) } } : result;
    });
  });
}
