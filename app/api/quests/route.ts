import { z } from "zod";
import { changeToday } from "@/lib/day-server";
import { setQuest } from "@/lib/quests";
import { fail, withCaller } from "@/lib/server";
import { MINIMUM, setMinimum } from "@/lib/streak";

const bodySchema = z.object({ day: z.string(), late: z.boolean().optional(), id: z.string().max(20), done: z.boolean() });

/** Clears or un-clears one of today's quests, or the minimum quest. Repeating a request never pays twice. */
export function POST(req: Request) {
  return withCaller(req, async ({ uid, allowed }) => {
    if (!allowed) return fail(403, "This account isn't on the guest list yet.");
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, "That quest request wasn't valid.");

    const { id, done } = parsed.data;
    if (id === MINIMUM.id) return changeToday(uid, parsed.data, (hero, current) => setMinimum(hero.progress, current, done));
    return changeToday(uid, parsed.data, (hero, current) =>
      current.quests.some((q) => q.id === id)
        ? setQuest(hero.progress, current, id, done)
        : fail(400, "That isn't one of today's quests."),
    );
  });
}
