"use client";

import { useSyncExternalStore } from "react";

/** Whether FitQuest can be reached. A phone can say it's online on Wi-Fi that leads nowhere, so failed calls count too. */
let online = true;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

export function setOnline(now: boolean) {
  clearTimeout(timer);
  // Keeps looking until it's back.
  if (!now) timer = setTimeout(look, 10_000);
  if (now === online) return;
  online = now;
  listeners.forEach((l) => l());
}

async function look() {
  try {
    if (!navigator.onLine) throw new Error();
    await fetch("/api/version", { cache: "no-store", signal: AbortSignal.timeout(8000) });
    setOnline(true);
  } catch {
    setOnline(false);
  }
}

if (typeof window !== "undefined") {
  if (!navigator.onLine) setOnline(false);
  addEventListener("offline", () => setOnline(false));
  addEventListener("online", look);
  document.addEventListener("visibilitychange", () => { if (!online && document.visibilityState === "visible") look(); });
}

export const isOnline = () => online;
export const onOnline = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const useOnline = () => useSyncExternalStore(onOnline, isOnline, () => true);
