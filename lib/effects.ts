"use client";

import { useSyncExternalStore } from "react";
import { PHONE_KEY } from "./client";

const KEY = `${PHONE_KEY}effects`;
const listeners = new Set<() => void>();

/** Whether the game's big effects play. Follows the phone's Reduce Motion until someone picks for themselves. */
export function fullEffects() {
  const choice = localStorage.getItem(KEY);
  return choice ? choice === "on" : !matchMedia("(prefers-reduced-motion: reduce)").matches;
}
/** The styles read this from the page itself. */
const show = () => { document.documentElement.dataset.effects = fullEffects() ? "full" : "calm"; };
if (typeof document !== "undefined") show();

export function setEffects(on: boolean) {
  localStorage.setItem(KEY, on ? "on" : "off");
  show();
  listeners.forEach((tell) => tell());
}
function listen(tell: () => void) {
  listeners.add(tell);
  return () => { listeners.delete(tell); };
}
export const useEffects = () => useSyncExternalStore(listen, fullEffects, () => false);
