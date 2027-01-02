"use client";

import { api } from "./client";
import type { Reminders } from "./reminders";

/** The address this phone was last saved with. Starts with PHONE_KEY, written out because client.ts loads this file first. */
const SAVED = "fitquest:push";

/** Whether this phone can get reminders. "install" means it can once the app is on the Home Screen. */
export function support(): "ok" | "install" | "none" {
  if ("serviceWorker" in navigator && "PushManager" in window && "Notification" in window) return "ok";
  return /iPhone|iPad|iPod/.test(navigator.userAgent) && !matchMedia("(display-mode: standalone)").matches ? "install" : "none";
}

const current = async () => (await navigator.serviceWorker.getRegistration("/"))?.pushManager.getSubscription() ?? null;
const same = (a: ArrayBuffer | null, b: Uint8Array) => !!a && a.byteLength === b.length && new Uint8Array(a).every((n, i) => n === b[i]);

/** Gives this phone an address for reminders. Permission must already be given. */
async function connect(key: string): Promise<PushSubscription> {
  const text = atob(key.replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = Uint8Array.from(text, (c) => c.charCodeAt(0));
  await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
  const { pushManager } = await navigator.serviceWorker.ready;
  const old = await pushManager.getSubscription();
  if (old && same(old.options.applicationServerKey, bytes)) return old;
  await old?.unsubscribe();
  return pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes });
}

async function savePhone(key: string, reminders?: Reminders) {
  const phone = (await connect(key)).toJSON();
  await api("/api/reminders", { method: "PUT", body: { phone: { endpoint: phone.endpoint, keys: phone.keys }, ...(reminders ? { reminders } : {}) } });
  localStorage.setItem(SAVED, phone.endpoint!);
}

/** Asks for permission and turns reminders on here. Call it straight from a tap, or iPhones won't ask. */
export async function turnOn(key: string, reminders: Reminders) {
  if ((await Notification.requestPermission()) !== "granted") throw new Error("Notifications aren't allowed yet.");
  await savePhone(key, reminders);
}

/** Is this phone getting them? Waits for an address that is just being replaced. */
export const isOnHere = async () => (await refreshPhone(), support() === "ok" && Notification.permission === "granted" && !!localStorage.getItem(SAVED) && !!(await current()));

/** Stops reminders on this phone only. */
export async function turnOff() {
  const phone = await current().catch(() => null);
  const endpoint = phone?.endpoint ?? localStorage.getItem(SAVED);
  if (endpoint) await api("/api/reminders", { method: "DELETE", body: { endpoint } });
  await phone?.unsubscribe();
  localStorage.removeItem(SAVED);
}

/** Saves the phone's address again when it has changed. Quiet, because the settings screen shows any problem. */
let refreshing: Promise<void> | undefined;
export const refreshPhone = () => (refreshing ??= refresh().finally(() => { refreshing = undefined; }));
async function refresh() {
  try {
    const saved = localStorage.getItem(SAVED);
    if (!saved || support() !== "ok" || Notification.permission !== "granted") return;
    if ((await current())?.endpoint === saved) return;
    await savePhone((await api<{ key: string }>("/api/reminders")).key);
  } catch {}
}

/** Used when signing out. Never holds it up for long, and a phone that is gone is forgotten by the server later. */
export async function forgetPhone() {
  if (support() !== "ok") return;
  const stop = (async () => {
    const phone = await current();
    if (!phone) return;
    const { endpoint } = phone;
    await Promise.allSettled([phone.unsubscribe(), api("/api/reminders", { method: "DELETE", body: { endpoint } })]);
  })().catch(() => {});
  await Promise.race([stop, new Promise((done) => setTimeout(done, 3000))]);
}
