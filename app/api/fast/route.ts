import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { endFast, FAST_IDS, fastingBlock, removeFast, startFast, type FastHours } from "@/lib/fasting";
import type { Hero } from "@/lib/hero";
import { db, fail, withGuest } from "@/lib/server";

const at = z.int().positive();
const bodySchema = z.union([
  z.strictObject({ start: at, hours: z.literal(FAST_IDS) }),
  z.strictObject({ end: at.nullable() }),
  z.strictObject({ remove: at }),
]);

/** Starts, ends or drops a fast, or removes an old one. Repeating any of them changes nothing. */
export function POST(req: Request) {
  return withGuest(req, async (uid) => {
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, "Choose 12, 14 or 16 hours.");
    const body = parsed.data;
    const ref = db().doc(`users/${uid}`);
    return db().runTransaction(async (tx) => {
      const hero = (await tx.get(ref)).data() as Hero | undefined;
      if (!hero) return fail(409, "Create your hero first.");
      // Ending and removing always work, whatever the health settings say now.
      if ("start" in body && fastingBlock(hero.profile)) return fail(403, "The fasting timer is off for your health settings.");
      const fasting = "start" in body ? startFast(hero.fasting, { start: body.start, hours: body.hours as FastHours }, Date.now())
        : "end" in body ? endFast(hero.fasting, body.end, Date.now())
        : removeFast(hero.fasting, body.remove);
      if (typeof fasting === "string") return fail(409, fasting);
      tx.update(ref, { fasting, updatedAt: FieldValue.serverTimestamp() });
      return Response.json({ ok: true });
    });
  });
}
