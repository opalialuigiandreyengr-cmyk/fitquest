import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { seal, unseal, type Sealed } from "./secret";
import { db, emulated, serverSecret } from "./server";

/** Local runs use the pretend OpenRouter in tests/e2e/fake-openrouter.cjs, never the real one. */
export const OPENROUTER_URL = emulated ? "http://127.0.0.1:8787/api/v1" : "https://openrouter.ai/api/v1";

// The security rules give browsers no access to `private`, not even to its owner.
const ref = (uid: string) => db().doc(`users/${uid}/private/ai`);

export async function saveKey(uid: string, key: string) {
  await ref(uid).set({ key: seal(key, serverSecret(), uid), updatedAt: FieldValue.serverTimestamp() });
}

export async function deleteKey(uid: string) {
  await ref(uid).delete();
}

/** The owner's OpenRouter key, for server use only. Null when there is none that can be opened. */
export async function loadKey(uid: string): Promise<string | null> {
  const sealed = (await ref(uid).get()).data()?.key as Sealed | undefined;
  return sealed ? unseal(sealed, serverSecret(), uid) : null;
}
