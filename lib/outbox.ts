"use client";

import { useSyncExternalStore } from "react";
import { api, ApiError, firebase, PHONE_KEY } from "./client";
import type { Change } from "./changes";
import { today } from "./date";
import { isOnline, onOnline, setOnline } from "./online";

/**
 * Entries wait here, on the phone, until the server has them. They go one at a time, in the order they were made,
 * and the server ignores one it already has, so nothing is lost or counted twice.
 */
type Item = Change & { key: string; tries?: number };
type Result = { level: number; leveledUp: boolean };
type Box = {
  waiting: Item[];
  /** The server has these, but the saved day on this phone may not show them yet. */
  sent: Item[];
  /** Sending didn't work, so it's worth telling. */
  stuck: boolean;
  /** Entries the server refused after they had waited. */
  refused: { count: number; reason: string } | null;
};

const EMPTY: Box = { waiting: [], sent: [], stuck: false, refused: null };
/** A tap waits this long for an answer. After that the entry goes by itself. */
const PATIENCE = 2500;
const RETRY = 30_000;
const MAX_TRIES = 10;

let uid = "";
let box = EMPTY;
let timer: ReturnType<typeof setTimeout> | undefined;
let sending: Promise<void> | undefined;
let again = false;
const listeners = new Set<() => void>();
const waiters = new Map<string, { resolve: () => void; reject: (e: Error) => void }>();
/** A level gained while no screen was there to show it. */
let missed: number | undefined;
const miss = (level: number) => { missed = level; };
let levelUp: (level: number) => void = miss;

const place = () => `${PHONE_KEY}outbox:${uid}`;
function set(change: Partial<Box>) {
  box = { ...box, ...change };
  listeners.forEach((l) => l());
}
function stored(): Item[] {
  try {
    return JSON.parse(localStorage.getItem(place()) ?? "[]");
  } catch {
    return box.waiting;
  }
}
/** Starts from what is stored, because another open tab may have changed it. */
function change(edit: (items: Item[]) => Item[]) {
  const waiting = edit(stored());
  try {
    if (waiting.length) localStorage.setItem(place(), JSON.stringify(waiting));
    else localStorage.removeItem(place());
  } catch {} // A full phone still sends it while the app stays open.
  set({ waiting });
}

/** Called once the account is known. Sends whatever was left from last time. */
export function openOutbox(account: string) {
  if (uid !== account) {
    uid = account;
    missed = undefined;
    box = EMPTY;
    set({ waiting: stored() });
  }
  void flush();
}

if (typeof window !== "undefined") {
  onOnline(() => { if (isOnline()) void flush(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && box.waiting.length) void flush(); });
  addEventListener("storage", (e) => { if (uid && e.key === place()) set({ waiting: stored() }); });
}

/** Keeps an entry and sends it. Throws only when the server answers that it can't be saved. */
export function keep(entry: Change): Promise<void> {
  const key = crypto.randomUUID();
  change((items) => [...items, { ...entry, key }]);
  const answer = new Promise<void>((resolve, reject) => {
    waiters.set(key, { resolve, reject });
    setTimeout(() => letGo(key), PATIENCE);
  });
  void flush();
  return answer;
}
function letGo(key: string) {
  waiters.get(key)?.resolve();
  waiters.delete(key);
}

export function flush(): Promise<void> {
  again = true;
  // Two open tabs take turns, so entries keep their order.
  sending ??= (navigator.locks ? navigator.locks.request("fitquest-outbox", work) : work())
    .catch(() => {})
    .then(() => {
      sending = undefined;
      // Something may have been added in the last moment.
      if (again) return flush();
    });
  return sending;
}

async function work() {
  while (again) {
    again = false;
    for (let item = stored()[0]; uid && item; item = stored()[0]) if (!(await sendOne(item))) { again = false; return; }
  }
  clearTimeout(timer);
  if (box.stuck) set({ stuck: false });
}

/** False when sending has to wait. */
async function sendOne(item: Item): Promise<boolean> {
  const { key, kind, day, data, tries = 0 } = item, account = uid;
  if (firebase().auth.currentUser?.uid !== account) return false;
  const drop = () => change((items) => items.filter((i) => i.key !== key));
  try {
    const late = day !== today() && { late: true };
    const result = await api<Result>(`/api/${kind}`, { method: "POST", body: { ...data, day, ...late }, signal: AbortSignal.timeout(20_000) });
    if (uid !== account) return false;
    // Before it leaves the list, so it never blinks away in between.
    box = { ...box, sent: [...box.sent, item] };
    drop();
    letGo(key);
    if (result.leveledUp) levelUp(result.level);
    return true;
  } catch (e) {
    const status = e instanceof ApiError ? e.status : 0;
    const waiter = waiters.get(key);
    const later = !status || status === 401 || ((status >= 500 || status === 429) && !waiter && tries < MAX_TRIES);
    if (!later) {
      drop();
      waiters.delete(key);
      if (waiter) waiter.reject(e as Error);
      else set({ refused: { count: (box.refused?.count ?? 0) + 1, reason: (e as Error).message } });
      return true;
    }
    if (!status) setOnline(false);
    else change((items) => items.map((i) => (i.key === key ? { ...i, tries: tries + (status === 401 ? 0 : 1) } : i)));
    set({ stuck: true });
    for (const k of [...waiters.keys()]) letGo(k);
    clearTimeout(timer);
    timer = setTimeout(flush, RETRY);
    return false;
  }
}

/** Gives waiting entries a last chance. True when none are left. */
export async function finishSending(): Promise<boolean> {
  await Promise.race([flush(), new Promise((r) => setTimeout(r, 8000))]);
  return !stored().length;
}

/** Call when the saved day shows these, or after they had time to. */
export const forgetSent = (items: Item[]) => set({ sent: box.sent.filter((i) => !items.includes(i)) });
export const clearRefused = () => set({ refused: null });
export const pending = (): Change[] => [...box.sent, ...box.waiting];
export function onLevelUp(listener: (level: number) => void) {
  levelUp = listener;
  if (missed) listener(missed);
  missed = undefined;
  return () => { levelUp = miss; };
}
const listen = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const useOutbox = () => useSyncExternalStore(listen, () => box, () => EMPTY);
