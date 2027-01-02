import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { countTally } from "@/lib/day-server";
import type { Hero } from "@/lib/hero";
import { db, fail, withGuest } from "@/lib/server";
import { CHAPTERS, finishChapter } from "@/lib/story";

const bodySchema = z.object({ chapter: z.int().min(1).max(CHAPTERS.length) });

/** Finishes a chapter of the main story and pays for it. Repeating it never pays twice. */
export function POST(req: Request) {
  return withGuest(req, async (uid) => {
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, "That chapter wasn't valid.");
    const ref = db().doc(`users/${uid}`);
    return db().runTransaction(async (tx) => {
      const hero = (await tx.get(ref)).data() as Hero | undefined;
      if (!hero) return fail(409, "Create your hero first.");
      const tally = hero.tally ?? (await countTally(tx, ref));
      const done = finishChapter({ ...hero, tally }, parsed.data.chapter);
      if (typeof done === "string") return fail(409, done);
      if (done) tx.update(ref, { ...done, tally, updatedAt: FieldValue.serverTimestamp() });
      const level = (done?.progress ?? hero.progress).level;
      return Response.json({ level, leveledUp: level > hero.progress.level });
    });
  });
}
