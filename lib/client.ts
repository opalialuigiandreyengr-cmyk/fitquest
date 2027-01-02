"use client";

import { getApps, initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth, signOut } from "firebase/auth";
import {
  clearIndexedDbPersistence, connectFirestoreEmulator, getFirestore, initializeFirestore,
  persistentLocalCache, persistentMultipleTabManager, terminate,
} from "firebase/firestore";
import { setOnline } from "./online";
import { forgetPhone } from "./push";

const emulated = process.env.NEXT_PUBLIC_USE_EMULATORS === "1";

const config = emulated
  ? { apiKey: "demo", authDomain: "localhost", projectId: "demo-fitquest" }
  : {
      apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
      authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    };

export const isConfigured = !!config.apiKey && !!config.projectId;

/** Call only when isConfigured is true. */
export function firebase() {
  const fresh = getApps().length === 0;
  const app = fresh ? initializeApp(config) : getApps()[0];
  const auth = getAuth(app);
  // Keeps a copy on the phone, so the app opens with the last known data and updates it right after.
  const db = fresh
    ? initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) })
    : getFirestore(app);
  if (fresh && emulated) {
    connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
    connectFirestoreEmulator(db, "127.0.0.1", 8080);
  }
  return { auth, db };
}

function clearPhone() {
  for (const key of Object.keys(localStorage)) if (key.startsWith(PHONE_KEY)) localStorage.removeItem(key);
}

/** Removes what belongs to the old records, after they were erased or replaced. Choices such as sound stay. */
export function forgetRecords() {
  for (const key of Object.keys(localStorage)) if (/^fitquest:(outbox|gate|coach|tips):/.test(key)) localStorage.removeItem(key);
}

let erasing = false;
/** While the account is being deleted, its hero going missing must not open the screen for making a new one. */
export const isErasing = () => erasing;
export const setErasing = (on: boolean) => { erasing = on; };

/** Signs out and removes this phone's copy of the data. */
export const leave = () => leaveTo("/");
export async function leaveTo(place: string) {
  const { auth, db } = firebase();
  // First, so closing the app as soon as the sign-in screen shows leaves nothing behind.
  clearPhone();
  // Needs the sign-in, so it goes before signing out.
  await forgetPhone();
  await signOut(auth);
  await terminate(db);
  // Another open tab can hold on to the copy. Signing out must still finish.
  await clearIndexedDbPersistence(db).catch(() => {});
  clearPhone();
  location.replace(place);
}

/** Keys for things kept only on this phone. Signing out removes everything under this prefix. */
export const PHONE_KEY = "fitquest:";

/** The server answered, and the answer was no. */
export class ApiError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

/** Calls our API as the signed-in user. Throws an Error with a readable message. */
export async function send(path: string, init: { method?: string; body?: unknown; large?: boolean; signal?: AbortSignal } = {}): Promise<Response> {
  let res: Response;
  try {
    // Renewing the sign-in needs internet too.
    const token = await firebase().auth.currentUser?.getIdToken();
    res = await fetch(path, {
      method: init.method ?? "GET",
      // Lets a save finish even if the app is closed right after a tap.
      // Browsers refuse that for bodies over 64 KB, such as photos.
      keepalive: init.method !== undefined && !init.large,
      signal: init.signal,
      headers: {
        authorization: `Bearer ${token ?? ""}`,
        ...(init.body === undefined ? {} : { "content-type": "application/json" }),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
    setOnline(true);
  } catch {
    // A call that was stopped on purpose, or that took too long, says nothing about the connection.
    if (!init.signal?.aborted) setOnline(false);
    throw new Error("Can't reach FitQuest. Check your connection and try again.");
  }
  if (!res.ok) throw new ApiError((await res.json().catch(() => null))?.error ?? "Something went wrong. Try again.", res.status);
  return res;
}

/** Like `send`, for answers in JSON. */
export async function api<T>(path: string, init: Parameters<typeof send>[1] = {}): Promise<T> {
  const data = await (await send(path, init)).json().catch(() => null);
  if (data === null) throw new Error("Something went wrong. Try again.");
  return data as T;
}
