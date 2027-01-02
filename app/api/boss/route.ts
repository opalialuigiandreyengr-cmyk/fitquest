import { z } from "zod";
import { bossOn, claimBoss, hitBoss } from "@/lib/boss";
import { changeToday } from "@/lib/day-server";
import { fail, withGuest } from "@/lib/server";

const bodySchema = z.object({ day: z.string() });

/** Picks up the reward for a beaten boss. Repeating it never pays twice. */
export function POST(req: Request) {
  return withGuest(req, async (uid) => {
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, "That request wasn't valid.");
    const { day } = parsed.data;
    return changeToday(uid, parsed.data, (hero, current) => {
      const started = !hero.boss || bossOn(hero.boss, day) !== hero.boss;
      const log = started ? hitBoss(hero.boss, day, current) : hero.boss!;
      const result = claimBoss(hero.progress, log);
      if (!result && !log.now.claimed) return fail(409, "The boss is still standing. Try again in a moment.");
      return result && { progress: result.progress, day: current, hero: { boss: result.boss } };
    });
  });
}
