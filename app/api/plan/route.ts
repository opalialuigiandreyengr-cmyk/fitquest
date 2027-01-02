import { FieldValue } from "firebase-admin/firestore";
import { planChangeSchema } from "@/lib/plan-change";
import { db, fail, withGuest } from "@/lib/server";

/** Changes the training days, the workout length, or both. Nothing else on the profile, and no targets depend on them. */
export function POST(req: Request) {
  return withGuest(req, async (uid) => {
    const parsed = planChangeSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, "That plan change isn't valid.");
    const { days, minutes } = parsed.data, hero = db().doc(`users/${uid}`);
    if (!(await hero.get()).exists) return fail(409, "Create your hero first.");
    await hero.update({ ...(days && { "profile.trainingDays": days }), ...(minutes && { "profile.sessionMinutes": minutes }), updatedAt: FieldValue.serverTimestamp() });
    return Response.json({ ok: true });
  });
}
