import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { today } from "./date";
import { AUTO_MODEL, isFreeModel, readFreeModels, type FreeModel } from "./openrouter";
import { seal, unseal, type Sealed } from "./secret";
import { db, emulated, serverSecret } from "./server";

/** Local runs use the pretend OpenRouter in tests/e2e/fake-openrouter.cjs, never the real one. */
export const OPENROUTER_URL = emulated ? "http://127.0.0.1:8787/api/v1" : "https://openrouter.ai/api/v1";

// The security rules give browsers no access to `private`, not even to its owner.
const ref = (uid: string) => db().doc(`users/${uid}/private/ai`);

export async function saveKey(uid: string, key: string) {
  await ref(uid).set({ key: seal(key, serverSecret(), uid), updatedAt: FieldValue.serverTimestamp() }, { merge: true });
}

export async function saveModel(uid: string, model: string) {
  await ref(uid).set({ model, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
}

export async function deleteKey(uid: string) {
  await ref(uid).delete();
}

/** The owner's OpenRouter key and model, for server use only. The key is null when none can be opened. */
export async function loadAi(uid: string): Promise<{ key: string | null; model: string }> {
  const saved = (await ref(uid).get()).data() as { key?: Sealed; model?: string } | undefined;
  return {
    key: saved?.key ? unseal(saved.key, serverSecret(), uid) : null,
    model: saved?.model && isFreeModel(saved.model) ? saved.model : AUTO_MODEL,
  };
}

let cache: { at: number; models: FreeModel[] } | undefined;

/** Today's free models, remembered for ten minutes. Null when OpenRouter can't be reached. */
export async function freeModels(): Promise<FreeModel[] | null> {
  if (cache && Date.now() - cache.at < 600_000) return cache.models;
  try {
    const res = await fetch(`${OPENROUTER_URL}/models`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    const models = res.ok ? readFreeModels(await res.json(), today()) : null;
    if (models) cache = { at: Date.now(), models };
    return models;
  } catch {
    return null;
  }
}
