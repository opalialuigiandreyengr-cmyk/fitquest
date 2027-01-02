import "server-only";
import { FieldValue, type DocumentReference, type Transaction } from "firebase-admin/firestore";
import { moveTally, tallyFrom } from "./badges";
import { hitBoss } from "./boss";
import { canSave, LATE_DAYS } from "./changes";
import { today } from "./date";
import type { Progress } from "./game";
import type { Hero } from "./hero";
import { questsFor, type QuestDay } from "./quests";
import { db, fail } from "./server";
import { updateStreak } from "./streak";

type Change = { progress: Progress; day: QuestDay; hero?: Pick<Hero, "recentFoods" | "feats" | "boss"> } | null | Response;

/** Counts all saved days for the badges. Needed once, for a hero from before them. */
export const countTally = async (tx: Transaction, hero: DocumentReference) => tallyFrom((await tx.get(hero.collection("days"))).docs.map((d) => d.data() as QuestDay));

/**
 * Applies a change to a day and the hero together. Null means nothing to save. The day is today, or an earlier one
 * for an entry that was waiting on a phone without internet (`late`).
 */
export async function changeToday(
  uid: string,
  { day, late }: { day: string; late?: boolean },
  change: (hero: Hero, day: QuestDay) => Change,
): Promise<Response> {
  if (!canSave(day, today(), late)) return fail(409, late ? `It waited more than ${LATE_DAYS} days.` : "A new day has started. Try that again.");

  const store = db();
  const heroRef = store.doc(`users/${uid}`);
  const dayRef = heroRef.collection("days").doc(day);

  return store.runTransaction(async (tx) => {
    const [heroSnap, daySnap] = await tx.getAll(heroRef, dayRef);
    const hero = heroSnap.data() as Hero | undefined;
    if (!hero) return fail(409, "Create your hero first.");
    if (late && day < hero.startedOn) return fail(409, "That day was before your hero began.");

    const current = (daySnap.data() as QuestDay | undefined) ?? { quests: questsFor(hero, day), done: [] };
    const result = change(hero, current);
    if (result instanceof Response) return result;
    let progress = hero.progress;
    if (result) {
      const tally = moveTally(hero.tally ?? (await countTally(tx, heroRef)), current, result.day);
      const next = updateStreak(result.progress, hero.streak, day, current, result.day);
      progress = next.progress;
      const updatedAt = FieldValue.serverTimestamp();
      tx.update(heroRef, { boss: hitBoss(hero.boss, day, result.day), ...result.hero, progress, streak: next.streak, tally, updatedAt });
      tx.set(dayRef, { ...result.day, updatedAt });
    }
    const { level } = progress;
    return Response.json({ level, leveledUp: level > hero.progress.level });
  });
}
