import { z } from "zod";
import { activitySchema, addActivity, removeActivity, stepGoalOf } from "@/lib/activity";
import { tooMuch } from "@/lib/changes";
import { changeToday } from "@/lib/day-server";
import { fail, withGuest } from "@/lib/server";

const when = { day: z.string(), late: z.boolean().optional() };
const addSchema = z.object({ ...when, add: activitySchema });
const removeSchema = z.object({ ...when, remove: z.uuid() });

/** Logs or removes an exercise. Its id makes retries safe. */
export function POST(req: Request) {
  return withGuest(req, async (uid) => {
    const json = await req.json().catch(() => null);
    const removal = removeSchema.safeParse(json);
    if (removal.success) return changeToday(uid, removal.data, (hero, day) => removeActivity(hero.progress, day, removal.data.remove, stepGoalOf(hero)));

    const parsed = addSchema.safeParse(json);
    if (!parsed.success) return fail(400, parsed.error.issues.some((i) => i.message === "too fast") ? "That's faster than anyone can go. Check the time and the distance." : "That exercise wasn't valid. Check the time and the distance.");
    return changeToday(uid, parsed.data, (hero, day) => {
      const result = addActivity(hero.progress, day, parsed.data.add, stepGoalOf(hero));
      const over = result && tooMuch(result.day);
      return over ? fail(400, over) : result;
    });
  });
}
