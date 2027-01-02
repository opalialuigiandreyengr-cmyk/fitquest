"use client";

import { useSyncExternalStore } from "react";
import type { ActivityType } from "./activity";
import { PHONE_KEY } from "./client";
import { play } from "./sound";
import { addFix, MAX_ERROR, metersOf, newTrack, pauseTrack, resumeTrack, type Track } from "./track";

/**
 * Records a walk, run or ride. It lives outside the screens, so it goes on while another part of the app is open.
 * A web app gets no GPS once the phone is locked, so the screen is asked to stay on. What was recorded is kept on
 * the phone, and carries on after the app was closed.
 */
export type Signal = "off" | "finding" | "good" | "weak" | "denied" | "missing";
type State = { track: Track | null; signal: Signal };

const KEY = `${PHONE_KEY}track`;
const SAVE_MS = 4000;
const OFF: State = { track: null, signal: "off" };
let state = OFF, ready = false;
let watch: number | undefined, lock: WakeLockSentinel | undefined, savedAt = 0;
const listeners = new Set<() => void>();

function set(change: Partial<State>) {
  state = { ...state, ...change };
  listeners.forEach((l) => l());
}
function store(force = false, first = false) {
  if (!force && Date.now() - savedAt < SAVE_MS) return;
  savedAt = Date.now();
  try {
    // Signing out empties the phone, and this must not put the route back.
    if (!first && localStorage.getItem(KEY) === null) return;
    if (state.track) localStorage.setItem(KEY, JSON.stringify(state.track));
    else localStorage.removeItem(KEY);
  } catch {} // A full phone still records while the app stays open.
}
const running = () => !!state.track && !state.track.pausedAt;

async function stayAwake() {
  if (!running() || document.hidden || (lock && !lock.released)) return;
  try {
    lock = await navigator.wakeLock?.request("screen");
    if (!running()) void lock?.release();
  } catch {} // Low power mode can refuse. The screen then says to keep it on.
}
function listen() {
  void stayAwake();
  if (watch !== undefined) return;
  if (!navigator.geolocation) return set({ signal: "missing" });
  set({ signal: "finding" });
  watch = navigator.geolocation.watchPosition(
    ({ coords }) => {
      if (!state.track) return;
      const before = Math.floor(metersOf(state.track) / 1000);
      // The phone's own time of a reading can be wrong after it slept, so the clock is used.
      const track = addFix(state.track, { lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy, at: Date.now() });
      set({ track, signal: coords.accuracy <= MAX_ERROR ? "good" : "weak" });
      store();
      if (Math.floor(metersOf(track) / 1000) > before) {
        play("go");
        navigator.vibrate?.([120, 80, 120]);
      }
    },
    (error) => {
      if (error.code !== error.PERMISSION_DENIED) return set({ signal: "weak" });
      stop();
      // Nothing was recorded yet, so there is nothing to keep.
      if (state.track && !state.track.spots.length) { set({ track: null, signal: "denied" }); store(true); }
      else if (state.track) { set({ track: pauseTrack(state.track, Date.now()), signal: "denied" }); store(true); }
      else set({ signal: "denied" });
    },
    { enableHighAccuracy: true, maximumAge: 0, timeout: 30_000 },
  );
}
function stop() {
  if (watch !== undefined) navigator.geolocation.clearWatch(watch);
  watch = undefined;
  void lock?.release().catch(() => {});
  lock = undefined;
}

/** Picks up what was going on before the app was closed. */
function open() {
  if (ready || typeof window === "undefined") return;
  ready = true;
  try {
    const track = JSON.parse(localStorage.getItem(KEY) ?? "null") as Track | null;
    if (track?.spots) state = { track, signal: "off" };
  } catch {}
  document.addEventListener("visibilitychange", () => { 
    if (document.hidden) return store(true);
    // Some phones don't start the GPS again by themselves.
    if (running()) { stop(); listen(); }
  });
  addEventListener("pagehide", () => store(true));
  if (running()) setTimeout(listen);
}

export function startTrack(type: ActivityType) {
  set({ track: newTrack(crypto.randomUUID(), type, Date.now()) });
  store(true, true);
  listen();
}
export function pause() {
  if (!state.track) return;
  stop();
  set({ track: pauseTrack(state.track, Date.now()), signal: "off" });
  store(true);
}
export function resume() {
  if (!state.track) return;
  set({ track: resumeTrack(state.track, Date.now()) });
  store(true);
  listen();
}
/** Forgets the recording, once it is saved or not wanted. */
export function clearTrack() {
  stop();
  set(OFF);
  store(true);
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export function useRecorder(): State {
  open();
  return useSyncExternalStore(subscribe, () => state, () => OFF);
}
