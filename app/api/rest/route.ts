import { z } from "zod";
import { changeToday } from "@/lib/day-server";
import { canSwap, setRest } from "@/lib/quests";
import { fail, withGuest } from "@/lib/server";

const bodySchema = z.object({ day: z.string(), late: z.boolean().optional(), rest: z.boolean() });

/** Swaps today's training for stretching, or back. It pays nothing by itself, and repeating it is safe. */
export function POST(req: Request) {
  return withGuest(req, async (uid) => {
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, "That rest day couldn't be saved.");
    const { day, rest } = parsed.data;
    return changeToday(uid, parsed.data, (hero, current) => {
      if (!!current.rest !== rest && !canSwap(current)) return fail(400, "Today's workout is already done, so it can't be swapped.");
      const next = setRest(hero, day, current, rest);
      return next && { progress: hero.progress, day: next };
    });
  });
}
