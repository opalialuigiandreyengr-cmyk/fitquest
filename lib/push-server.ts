import "server-only";
import { createECDH, hkdfSync } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { generateRequestDetails } from "web-push";
import { today } from "./date";
import type { Hero } from "./hero";
import type { QuestDay } from "./quests";
import { dueNow, goodEndpoint, type Push } from "./reminders";
import { db, emulated, serverSecret } from "./server";

export type Phone = { endpoint: string; keys: { p256dh: string; auth: string } };
/** users/{uid}/private/push, which no browser can read. */
type Saved = { phones?: Phone[]; sent?: string[] };
const MAX_PHONES = 5;
const ref = (uid: string) => db().doc(`users/${uid}/private/push`);
/** When the clock last ran, to tell the owner if it stopped. */
const clockRef = () => db().doc("server/reminders");
export const clockRan = async () => (((await clockRef().get()).data() as { at?: number } | undefined)?.at ?? 0);

let pair: { publicKey: string; privateKey: string } | undefined;
/** The app's push identity. Made from the service account, so there is no extra secret to set up. */
export function pushKeys() {
  if (pair) return pair;
  const curve = createECDH("prime256v1");
  curve.setPrivateKey(Buffer.from(hkdfSync("sha256", serverSecret(), "", "fitquest web push v1", 32)));
  return (pair = { publicKey: curve.getPublicKey("base64url"), privateKey: curve.getPrivateKey().toString("base64url") });
}

export const canSendTo = (endpoint: string) => goodEndpoint(endpoint) || (emulated && endpoint.startsWith("http://127.0.0.1:8788/"));

/** Adds a phone and saves the choices. The oldest phone goes when there are too many. */
export async function savePhone(uid: string, phone: Phone | undefined, reminders: Omit<NonNullable<Hero["reminders"]>, "on"> | undefined) {
  const hero = db().doc(`users/${uid}`);
  return db().runTransaction(async (tx) => {
    const [h, p] = await tx.getAll(hero, ref(uid));
    if (!h.exists) return false;
    const saved = (p.data() as Saved | undefined)?.phones ?? [];
    const phones = phone ? [...saved.filter((s) => s.endpoint !== phone.endpoint), phone].slice(-MAX_PHONES) : saved;
    if (phone) tx.set(ref(uid), { phones }, { merge: true });
    const next = reminders ?? (h.data() as Hero).reminders;
    if (next) tx.update(hero, { reminders: { ...next, on: phones.length > 0 }, updatedAt: FieldValue.serverTimestamp() });
    return true;
  });
}

export async function removePhones(uid: string, endpoints: string[]) {
  const hero = db().doc(`users/${uid}`);
  await db().runTransaction(async (tx) => {
    const [h, p] = await tx.getAll(hero, ref(uid));
    const saved = (p.data() as Saved | undefined)?.phones ?? [];
    const phones = saved.filter((s) => !endpoints.includes(s.endpoint));
    if (phones.length === saved.length) return;
    tx.set(ref(uid), { phones }, { merge: true });
    if (!phones.length && (h.data() as Hero | undefined)?.reminders) tx.update(hero, { "reminders.on": false });
  });
}

type Result = "sent" | "gone" | "failed";
async function sendTo(phone: Phone, { title, body, url, tag }: Omit<Push, "key">): Promise<Result> {
  try {
    const { publicKey, privateKey } = pushKeys();
    const req = generateRequestDetails(phone, JSON.stringify({ title, body, url, tag }), {
      vapidDetails: { subject: "https://fitquest-ebon.vercel.app", publicKey, privateKey }, TTL: 2 * 3600, urgency: "high", topic: tag, contentEncoding: "aes128gcm",
    });
    const res = await fetch(req.endpoint, { method: "POST", headers: req.headers as Record<string, string>, body: new Uint8Array(req.body!), redirect: "error", signal: AbortSignal.timeout(10_000) });
    if (res.ok) return "sent";
    // The address itself is private, so only the service and its answer are logged.
    console.warn("Push refused:", new URL(phone.endpoint).hostname, res.status, (await res.text()).slice(0, 200));
    return res.status === 404 || res.status === 410 ? "gone" : "failed";
  } catch (error) {
    console.warn("Push failed:", (error as Error).message);
    return "failed";
  }
}

async function sendAll(uid: string, phones: Phone[], push: Omit<Push, "key">) {
  const results = await Promise.all(phones.map((p) => sendTo(p, push)));
  const gone = phones.filter((_, i) => results[i] === "gone").map((p) => p.endpoint);
  if (gone.length) await removePhones(uid, gone);
  return results;
}

/** A test for one phone. */
export async function sendTest(uid: string, endpoint: string): Promise<Result> {
  const phone = ((await ref(uid).get()).data() as Saved | undefined)?.phones?.find((p) => p.endpoint === endpoint);
  if (!phone) return "gone";
  return (await sendAll(uid, [phone], { title: "Reminders work", body: "This is how FitQuest will tap you on the shoulder.", url: "/settings/reminders", tag: "test" }))[0];
}

/** Sends everyone what is due. Each one is marked first, so two runs at once can't send it twice. */
export async function runClock(now: number) {
  const day = today(new Date(now));
  const heroes = await db().collection("users").where("reminders.on", "==", true).get();
  await Promise.all(heroes.docs.map(async (snap) => {
    try {
      const hero = snap.data() as Hero;
      // An empty day needs the most reminders. If even that has none, there is nothing to look up.
      if (!dueNow(hero, day, null, [], now).length) return;
      const { due, phones } = await db().runTransaction(async (tx) => {
        const [d, p] = await tx.getAll(snap.ref.collection("days").doc(day), ref(snap.id));
        const { phones = [], sent = [] } = (p.data() ?? {}) as Saved;
        const due = dueNow(hero, day, (d.data() as QuestDay | undefined) ?? null, sent, now);
        if (due.length) tx.set(ref(snap.id), { sent: [...sent, ...due.map((x) => x.key)].slice(-20) }, { merge: true });
        return { due, phones };
      });
      for (const push of due) await sendAll(snap.id, phones, push);
    } catch (error) {
      // One account's problem must not stop the others.
      console.error("Reminder failed:", (error as Error).message);
    }
  }));
  await clockRef().set({ at: now });
}
