import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { today } from "@/lib/date";
import type { Hero } from "@/lib/hero";
import { questsFor, setQuest, type QuestDay } from "@/lib/quests";
import { db, fail, withCaller } from "@/lib/server";

const bodySchema = z.object({ day: z.string(), id: z.string().max(20), done: z.boolean() });

/** Clears or un-clears one of today's quests. Repeating a request never pays twice. */
export function POST(req: Request) {
  return withCaller(req, async ({ uid, allowed }) => {
    if (!allowed) return fail(403, "This account isn't on the guest list yet.");
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, "That quest request wasn't valid.");

    const { id, done } = parsed.data;
    const day = today();
    if (parsed.data.day !== day) return fail(409, "A new day has started. Here are your new quests.");

    const store = db();
    const heroRef = store.doc(`users/${uid}`);
    const dayRef = heroRef.collection("days").doc(day);

    return store.runTransaction(async (tx) => {
      const [heroSnap, daySnap] = await tx.getAll(heroRef, dayRef);
      const hero = heroSnap.data() as Hero | undefined;
      if (!hero) return fail(409, "Create your hero first.");
      const current = (daySnap.data() as QuestDay | undefined) ?? { quests: questsFor(hero, day), done: [] };
      if (!current.quests.some((q) => q.id === id)) return fail(400, "That isn't one of today's quests.");

      const result = setQuest(hero.progress, current, id, done);
      if (result) {
        const updatedAt = FieldValue.serverTimestamp();
        tx.update(heroRef, { progress: result.progress, updatedAt });
        tx.set(dayRef, { ...result.day, updatedAt });
      }
      const level = result?.progress.level ?? hero.progress.level;
      return Response.json({ level, leveledUp: level > hero.progress.level });
    });
  });
}
