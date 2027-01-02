import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { hitBoss } from "./boss";
import { today } from "./date";
import type { Progress } from "./game";
import type { Hero } from "./hero";
import { questsFor, type QuestDay } from "./quests";
import { db, fail } from "./server";
import { updateStreak } from "./streak";

type Change = { progress: Progress; day: QuestDay; hero?: Pick<Hero, "recentFoods" | "feats" | "boss"> } | null | Response;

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
    let progress = hero.progress;
    if (result) {
      const next = updateStreak(result.progress, hero.streak, day, current, result.day);
      progress = next.progress;
      const updatedAt = FieldValue.serverTimestamp();
      tx.update(heroRef, { boss: hitBoss(hero.boss, day, result.day), ...result.hero, progress, streak: next.streak, updatedAt });
      tx.set(dayRef, { ...result.day, updatedAt });
    }
    const { level } = progress;
    return Response.json({ level, leveledUp: level > hero.progress.level });
  });
}
