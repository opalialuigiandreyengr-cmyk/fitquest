import { FieldValue } from "firebase-admin/firestore";
import { today } from "@/lib/date";
import type { Hero } from "@/lib/hero";
import { db, fail, withGuest } from "@/lib/server";
import { actionSchema, shopChange } from "@/lib/shop";

/** Buys, wears, adds or undoes something in the shop. Ids make retries safe. */
export function POST(req: Request) {
  return withGuest(req, async (uid) => {
    const parsed = actionSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, parsed.error.issues[0].message);
    const ref = db().doc(`users/${uid}`);
    return db().runTransaction(async (tx) => {
      const hero = (await tx.get(ref)).data() as Hero | undefined;
      if (!hero) return fail(409, "Create your hero first.");
      const result = shopChange(hero, today(), parsed.data);
      if (typeof result === "string") return fail(409, result);
      if (result) tx.update(ref, { ...result, updatedAt: FieldValue.serverTimestamp() });
      return Response.json({ ok: true });
    });
  });
}
