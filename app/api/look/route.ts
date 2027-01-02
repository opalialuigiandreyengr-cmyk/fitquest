import { FieldValue } from "firebase-admin/firestore";
import { lookSchema } from "@/lib/look";
import { db, fail, withGuest } from "@/lib/server";

/** Saves how the hero is drawn and the app's colours. */
export function POST(req: Request) {
  return withGuest(req, async (uid) => {
    const parsed = lookSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success || !Object.keys(parsed.data).length) return fail(400, "That look isn't valid.");
    const hero = db().doc(`users/${uid}`);
    if (!(await hero.get()).exists) return fail(409, "Create your hero first.");
    await hero.update({ ...Object.fromEntries(Object.entries(parsed.data).map(([k, v]) => [`look.${k}`, v])), updatedAt: FieldValue.serverTimestamp() });
    return Response.json({ ok: true });
  });
}
