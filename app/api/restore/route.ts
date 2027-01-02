import { z } from "zod";
import { restoreDays, restoreHero } from "@/lib/account-server";
import { replaceChats } from "@/lib/chats-server";
import { today } from "@/lib/date";
import { cleanChats, cleanDays, cleanHero, cleanWeights } from "@/lib/restore";
import { fail, withGuest } from "@/lib/server";

const bodySchema = z.union([
  z.object({ days: z.record(z.string(), z.unknown()) }),
  z.object({ chats: z.array(z.unknown()) }),
  z.object({ hero: z.unknown(), weights: z.array(z.unknown()), keep: z.array(z.string()).max(20_000) }),
]);

/**
 * Loads one part of a full copy: some days, the chats, or last the hero. The hero part also removes days the copy
 * doesn't have, so until then nothing is lost. Any part can be sent again.
 */
export const POST = (req: Request) =>
  withGuest(req, async (uid) => {
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, "That copy couldn't be read.");
    const body = parsed.data, now = Date.now(), day = today(new Date(now));
    if ("days" in body) await restoreDays(uid, cleanDays(body.days, day));
    else if ("chats" in body) await replaceChats(uid, cleanChats(body.chats));
    else {
      const hero = cleanHero(body.hero, now);
      if (!hero) return fail(400, "That copy is damaged, so it can't be loaded.");
      await restoreHero(uid, hero, cleanWeights(body.weights, day), body.keep);
    }
    return Response.json({ ok: true });
  });
