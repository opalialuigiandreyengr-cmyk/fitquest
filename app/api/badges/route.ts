import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { wearBadge } from "@/lib/badges";
import { countTally } from "@/lib/day-server";
import type { Hero } from "@/lib/hero";
import { db, fail, withGuest } from "@/lib/server";

const bodySchema = z.object({ title: z.string().max(20).nullable().optional(), seen: z.array(z.string().max(20)).max(100).optional() });

/** Puts on a title, or marks badges as seen. With neither, it only counts the days of a hero from before badges. */
export function POST(req: Request) {
  return withGuest(req, async (uid) => {
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, "That title wasn't valid.");
    const ref = db().doc(`users/${uid}`);
    return db().runTransaction(async (tx) => {
      const hero = (await tx.get(ref)).data() as Hero | undefined;
      if (!hero) return fail(409, "Create your hero first.");
      const tally = hero.tally ?? (await countTally(tx, ref));
      const badges = wearBadge({ ...hero, tally }, parsed.data);
      if (typeof badges === "string") return fail(409, badges);
      if (badges || !hero.tally) tx.update(ref, { tally, ...(badges && { badges }), updatedAt: FieldValue.serverTimestamp() });
      return Response.json({ ok: true });
    });
  });
}
