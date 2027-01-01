import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { today } from "@/lib/date";
import type { Hero } from "@/lib/hero";
import { db, fail, withCaller } from "@/lib/server";
import { computeTargets } from "@/lib/targets";
import { roundKg, WEIGHT_LIMITS } from "@/lib/weight";

const bodySchema = z.object({ day: z.string(), kg: z.number().min(WEIGHT_LIMITS.min).max(WEIGHT_LIMITS.max) });

/** Saves today's weight, replacing an earlier one from today, and refreshes the targets. */
export function POST(req: Request) {
  return withCaller(req, async ({ uid, allowed }) => {
    if (!allowed) return fail(403, "This account isn't on the guest list yet.");
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, `Enter a weight from ${WEIGHT_LIMITS.min} to ${WEIGHT_LIMITS.max} kg.`);

    const day = today();
    if (parsed.data.day !== day) return fail(409, "A new day has started. Try that again.");
    const kg = roundKg(parsed.data.kg);
    const heroRef = db().doc(`users/${uid}`);

    return db().runTransaction(async (tx) => {
      const hero = (await tx.get(heroRef)).data() as Hero | undefined;
      if (!hero) return fail(409, "Create your hero first.");
      const profile = { ...hero.profile, weightKg: kg };
      const updatedAt = FieldValue.serverTimestamp();
      tx.update(heroRef, {
        "profile.weightKg": kg,
        targets: computeTargets(profile, day),
        // On the first day this is a correction of the starting weight.
        ...(hero.startedOn === day && { startWeightKg: kg }),
        updatedAt,
      });
      tx.set(heroRef.collection("weights").doc(day), { kg, updatedAt });
      return Response.json({ ok: true });
    });
  });
}
