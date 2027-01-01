import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { foodSchema, MAX_OWN_FOODS, saveFood } from "@/lib/foods";
import type { Hero } from "@/lib/hero";
import { db, fail, withCaller } from "@/lib/server";

const bodySchema = z.union([z.object({ save: foodSchema }), z.object({ remove: z.string().max(40) })]);

/** Saves or removes one of the hero's own foods. Meals already logged keep their numbers. */
export function POST(req: Request) {
  return withCaller(req, async ({ uid, allowed }) => {
    if (!allowed) return fail(403, "This account isn't on the guest list yet.");
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, "That food wasn't valid. Check its name, calories and protein.");

    const body = parsed.data;
    const heroRef = db().doc(`users/${uid}`);
    return db().runTransaction(async (tx) => {
      const hero = (await tx.get(heroRef)).data() as Hero | undefined;
      if (!hero) return fail(409, "Create your hero first.");
      const foods = "save" in body ? saveFood(hero.foods, body.save) : (hero.foods ?? []).filter((f) => f.id !== body.remove);
      if (!foods) return fail(400, `You can keep up to ${MAX_OWN_FOODS} foods. Delete one first.`);
      tx.update(heroRef, { foods, updatedAt: FieldValue.serverTimestamp() });
      return Response.json({ ok: true });
    });
  });
}
