import { z } from "zod";
import { tooMuch } from "@/lib/changes";
import { changeToday } from "@/lib/day-server";
import { fail, withCaller } from "@/lib/server";
import { addDrink, DRINK_LIMITS, removeDrink, waterGoal } from "@/lib/water";

const id = z.uuid();
const bodySchema = z.union([
  z.object({ day: z.string(), late: z.boolean().optional(), add: z.object({ id, ml: z.int().min(DRINK_LIMITS.min).max(DRINK_LIMITS.max) }) }),
  z.object({ day: z.string(), late: z.boolean().optional(), remove: id }),
]);

/** Logs or removes a drink. The drink's id makes retries safe. */
export function POST(req: Request) {
  return withCaller(req, async ({ uid, allowed }) => {
    if (!allowed) return fail(403, "This account isn't on the guest list yet.");
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, `Enter an amount from ${DRINK_LIMITS.min} to ${DRINK_LIMITS.max} ml.`);

    const body = parsed.data;
    return changeToday(uid, body, (hero, day) => {
      const goal = waterGoal(day, hero);
      if ("remove" in body) return removeDrink(hero.progress, day, body.remove, goal);
      const result = addDrink(hero.progress, day, body.add, goal);
      const over = result && tooMuch(result.day);
      return over ? fail(400, over) : result;
    });
  });
}
