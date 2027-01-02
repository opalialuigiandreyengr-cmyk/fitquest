"use client";

import { VERSION } from "./version";

/** Every screen, so all of them open without internet. `tests/unit/offline.test.ts` checks that none is missing. */
export const PAGES = [
  "/", "/awaken", "/quests", "/log", "/coach", "/progress", "/hero",
  "/log/exercise", "/log/fasting", "/log/record", "/progress/activities", "/quests/story", "/progress/body", "/progress/calendar", "/progress/report", "/hero/badges", "/hero/edit", "/hero/goal", "/hero/shop",
  "/settings", "/settings/ai", "/settings/erase", "/settings/export", "/settings/look", "/settings/reminders",
];

const can = () => process.env.NODE_ENV === "production" && "serviceWorker" in navigator && "caches" in window;

/** Asks the service worker to keep this version of the app. Does nothing when it already has. */
export async function keepOffline() {
  if (!can()) return;
  try {
    await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
    (await navigator.serviceWorker.ready).active?.postMessage({ keep: VERSION, pages: PAGES });
  } catch {} // The app works without it, and tries again next time.
}

/** Whether this version is fully kept. Null when this browser can't. */
export async function offlineReady(): Promise<boolean | null> {
  if (!can()) return null;
  const name = `app-${VERSION}`;
  return (await caches.has(name)) && !!(await (await caches.open(name)).match("/offline-done"));
}
