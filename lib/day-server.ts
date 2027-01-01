import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { today } from "./date";
import type { Progress } from "./game";
import type { Hero } from "./hero";
import { questsFor, type QuestDay } from "./quests";
import { db, fail } from "./server";

type Change = { progress: Progress; day: QuestDay; hero?: Pick<Hero, "recentFoods"> } | null | Response;

/** Applies a change to today and the hero together. Null means nothing to save. */
export async function changeToday(
  uid: string,
  requestedDay: string,
  change: (hero: Hero, day: QuestDay) => Change,
): Promise<Response> {
  const day = today();
  if (requestedDay !== day) return fail(409, "A new day has started. Try that again.");

  const store = db();
  const heroRef = store.doc(`users/${uid}`);
  const dayRef = heroRef.collection("days").doc(day);

  return store.runTransaction(async (tx) => {
    const [heroSnap, daySnap] = await tx.getAll(heroRef, dayRef);
    const hero = heroSnap.data() as Hero | undefined;
    if (!hero) return fail(409, "Create your hero first.");

    const current = (daySnap.data() as QuestDay | undefined) ?? { quests: questsFor(hero, day), done: [] };
    const result = change(hero, current);
    if (result instanceof Response) return result;
    if (result) {
      const updatedAt = FieldValue.serverTimestamp();
      tx.update(heroRef, { ...result.hero, progress: result.progress, updatedAt });
      tx.set(dayRef, { ...result.day, updatedAt });
    }
    const level = result?.progress.level ?? hero.progress.level;
    return Response.json({ level, leveledUp: level > hero.progress.level });
  });
}
