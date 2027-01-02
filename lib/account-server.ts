import "server-only";
import { FieldValue, type DocumentReference, type WriteBatch } from "firebase-admin/firestore";
import { noTally } from "./badges";
import { today } from "./date";
import { startingProgress } from "./game";
import type { Hero } from "./hero";
import type { QuestDay } from "./quests";
import { auth, db } from "./server";
import { computeTargets } from "./targets";
import type { WeighIn } from "./weight";

const userRef = (uid: string) => db().doc(`users/${uid}`);

/** Saves many changes, in groups the database accepts. */
async function inBatches<T>(items: T[], write: (batch: WriteBatch, item: T) => void) {
  for (let i = 0; i < items.length; i += 400) {
    const batch = db().batch();
    for (const item of items.slice(i, i + 400)) write(batch, item);
    await batch.commit();
  }
}

/** Erases everything logged and earned. The profile, the reminders and the AI key stay. False when there is no hero. */
export async function clearRecords(uid: string): Promise<boolean> {
  const user = userRef(uid), hero = (await user.get()).data() as Hero | undefined;
  if (!hero) return false;
  await Promise.all(["days", "weights", "chats"].map((name) => db().recursiveDelete(user.collection(name))));
  const day = today(), { profile, reminders } = hero, updatedAt = FieldValue.serverTimestamp();
  const fresh: Hero = { profile, targets: computeTargets(profile, day), progress: startingProgress(profile), startWeightKg: profile.weightKg, startedOn: day, tally: noTally(), ...(reminders && { reminders }) };
  const batch = db().batch();
  batch.delete(user.collection("private").doc("chats"));
  batch.set(user.collection("weights").doc(day), { kg: profile.weightKg, updatedAt });
  batch.set(user, { ...fresh, createdAt: updatedAt, updatedAt });
  await batch.commit();
  return true;
}

/** Erases the account: all records, chats, keys and phones, then the sign-in itself. Safe to repeat. */
export async function deleteAccount(uid: string): Promise<{ signIn: boolean }> {
  await db().recursiveDelete(userRef(uid));
  try {
    await auth().deleteUser(uid);
  } catch (error) {
    if ((error as { code?: string }).code !== "auth/user-not-found") {
      console.error("Sign-in not removed:", error);
      return { signIn: false };
    }
  }
  return { signIn: true };
}

export const restoreDays = (uid: string, days: Record<string, QuestDay>) =>
  inBatches(Object.entries(days), (batch, [day, d]) => batch.set(userRef(uid).collection("days").doc(day), { ...d, updatedAt: FieldValue.serverTimestamp() }));

/** The last step: removes what isn't in the copy, then puts the hero in place. */
export async function restoreHero(uid: string, hero: Hero, weights: WeighIn[], keep: string[]) {
  const user = userRef(uid), updatedAt = FieldValue.serverTimestamp();
  const kept = new Set([...keep.map((d) => `days/${d}`), ...weights.map((w) => `weights/${w.day}`)]);
  const [days, old] = await Promise.all([user.collection("days").listDocuments(), user.collection("weights").listDocuments()]);
  const gone = [...days, ...old].filter((ref: DocumentReference) => !kept.has(`${ref.parent.id}/${ref.id}`));
  await inBatches(weights, (batch, { day, kg }) => batch.set(user.collection("weights").doc(day), { kg, updatedAt }));
  await inBatches(gone, (batch, ref) => batch.delete(ref));
  await db().runTransaction(async (tx) => {
    // Reminders belong to the phones that are signed in now.
    const now = (await tx.get(user)).data() as Hero | undefined;
    tx.set(user, { ...hero, ...(now?.reminders && { reminders: now.reminders }), createdAt: updatedAt, updatedAt });
  });
}
