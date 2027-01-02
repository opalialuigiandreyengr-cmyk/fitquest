import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { today } from "@/lib/date";
import type { Hero } from "@/lib/hero";
import { saveMeasured, sizesSchema } from "@/lib/measure";
import { db, fail, withGuest } from "@/lib/server";

const bodySchema = z.union([z.object({ day: z.string(), sizes: sizesSchema }), z.object({ remove: z.iso.date() })]);

/** Saves today's measurements, or removes a day's. Repeating either changes nothing. */
export function POST(req: Request) {
  return withGuest(req, async (uid) => {
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, "One of those sizes can't be right. Check it's in cm.");
    const body = parsed.data;
    if ("day" in body && body.day !== today()) return fail(409, "A new day has started. Try that again.");
    const ref = db().doc(`users/${uid}`);
    return db().runTransaction(async (tx) => {
      const hero = (await tx.get(ref)).data() as Hero | undefined;
      if (!hero) return fail(409, "Create your hero first.");
      const measured = "remove" in body ? saveMeasured(hero.measured, body.remove, {}) : saveMeasured(hero.measured, body.day, body.sizes);
      tx.update(ref, { measured, updatedAt: FieldValue.serverTimestamp() });
      return Response.json({ ok: true });
    });
  });
}
