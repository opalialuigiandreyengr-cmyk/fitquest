import { z } from "zod";
import { changeToday } from "@/lib/day-server";
import { fail, withGuest } from "@/lib/server";
import { isLikely, setSleep, sleepMinutes } from "@/lib/sleep";

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const bodySchema = z.object({ day: z.string(), late: z.boolean().optional(), sleep: z.object({ bed: time, wake: time }).nullable() });

/** Saves or removes last night's sleep. Sending the same times again changes nothing. */
export function POST(req: Request) {
  return withGuest(req, async (uid) => {
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, "Enter when you went to bed and when you woke up.");
    const { sleep } = parsed.data;
    if (sleep && !isLikely(sleepMinutes(sleep.bed, sleep.wake))) return fail(400, "Those times don't look right. Check AM and PM.");
    return changeToday(uid, parsed.data, (hero, today) => setSleep(hero.progress, today, sleep));
  });
}
