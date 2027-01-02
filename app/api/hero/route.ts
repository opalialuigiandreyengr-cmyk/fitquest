import { FieldValue } from "firebase-admin/firestore";
import { noTally } from "@/lib/badges";
import { turnsAround } from "@/lib/body";
import { today } from "@/lib/date";
import { startingProgress } from "@/lib/game";
import type { Hero } from "@/lib/hero";
import { profileSchema } from "@/lib/profile";
import { db, fail, withCaller } from "@/lib/server";
import { computeTargets } from "@/lib/targets";

/** Creates the hero, or updates the profile without touching earned progress. */
export function PUT(req: Request) {
  return withCaller(req, async ({ uid, allowed }) => {
    if (!allowed) return fail(403, "This account isn't on the guest list yet.");

    const parsed = profileSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, parsed.error.issues[0].message);

    const profile = parsed.data;
    const day = today();
    const targets = computeTargets(profile, day);
    const store = db();
    const userRef = store.doc(`users/${uid}`);

    await store.runTransaction(async (tx) => {
      const existing = (await tx.get(userRef)).data() as Hero | undefined;
      const updatedAt = FieldValue.serverTimestamp();
      if (existing) {
        tx.update(userRef, {
          profile,
          targets,
          // On the first day this is a correction of the starting weight.
          ...(existing.startedOn === day && { startWeightKg: profile.weightKg }),
          ...(existing.startedOn !== day &&
            existing.profile.goalWeightKg !== profile.goalWeightKg &&
            turnsAround(existing.goalFromKg ?? existing.startWeightKg, profile.weightKg, profile.goalWeightKg) && { goalFromKg: profile.weightKg }),
          updatedAt,
        });
      } else {
        const hero: Hero = {
          profile,
          targets,
          progress: startingProgress(profile),
          startWeightKg: profile.weightKg,
          startedOn: day,
          tally: noTally(),
        };
        tx.set(userRef, { ...hero, createdAt: updatedAt, updatedAt });
      }
      if (existing?.profile.weightKg !== profile.weightKg) {
        tx.set(userRef.collection("weights").doc(day), { kg: profile.weightKg, updatedAt });
      }
    });
    return Response.json({ ok: true });
  });
}
