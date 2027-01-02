"use client";

import { useEffect, useState } from "react";
import { PHONE_KEY } from "@/lib/client";
import { moveOf, type MoveId, type Plan, type Step } from "@/lib/workout";

/** A fight in progress. Kept on this phone, so a call or a closed app doesn't lose it. */
export type Run = {
  day: string;
  monster: Plan["monster"];
  steps: Step[];
  /** What was done in each set of each step. */
  log: number[][];
  /** The dumbbell used in each of those sets, or 0. Missing in fights started before weights were saved. */
  kgs?: number[][];
  at: number;
  /** "hold" is a timed set. "short" means too much was skipped to win. */
  phase: "set" | "hold" | "rest" | "won" | "short";
  /** When the running timer ends, in milliseconds. */
  until: number;
  /** Sets at the start, because skipping must not lower what counts as half. */
  planned: number;
  started: number;
  ended?: number;
};

export const READY_MS = 3000;
export const setsDone = (r: Run) => r.log.reduce((n, l) => n + l.length, 0);
export const setsLeft = (r: Run) => r.steps.reduce((n, s, i) => n + Math.max(0, s.sets - r.log[i].length), 0);
export const canWin = (r: Run) => setsDone(r) > 0 && setsDone(r) * 2 >= r.planned;

export const startRun = (plan: Plan, day: string, now: number): Run => ({
  day, monster: plan.monster, steps: plan.steps, log: plan.steps.map(() => []), kgs: plan.steps.map(() => []), at: 0, phase: "set", until: 0,
  planned: plan.steps.reduce((n, s) => n + s.sets, 0), started: now,
});

const end = (r: Run, now: number): Run => ({ ...r, phase: canWin(r) ? "won" : "short", until: 0, ended: now });

/** Moves past finished steps, or ends the fight when none are left. */
function onward(r: Run, now: number, restSecs: number): Run {
  let at = r.at;
  while (at < r.steps.length && r.log[at].length >= r.steps[at].sets) at++;
  if (at === r.steps.length) return end(r, now);
  return restSecs ? { ...r, at, phase: "rest", until: now + restSecs * 1000 } : { ...r, at, phase: "set", until: 0 };
}

/** A weight for every set done so far, whatever version of the app the fight was started in. */
const loadsOf = (r: Run, i: number) => r.log[i].map((_, n) => r.kgs?.[i]?.[n] ?? 0);

/** One finished set: a hit on the guardian, then a rest. */
export function strike(r: Run, now: number): Run {
  const step = r.steps[r.at];
  const log = r.log.map((l, i) => (i === r.at ? [...l, step.amount] : l));
  const kgs = r.steps.map((_, i) => (i === r.at ? [...loadsOf(r, i), (moveOf(step.move).load && step.kg) || 0] : loadsOf(r, i)));
  return onward({ ...r, log, kgs }, now, step.rest);
}
export const skipMove = (r: Run, now: number): Run =>
  onward({ ...r, steps: r.steps.map((s, i) => (i === r.at ? { ...s, sets: r.log[i].length } : s)) }, now, 0);
export const finishNow = end;
export const hold = (r: Run, now: number): Run => ({ ...r, phase: "hold", until: now + READY_MS + r.steps[r.at].amount * 1000 });
export const stopTimer = (r: Run): Run => ({ ...r, phase: "set", until: 0 });
export const changeStep = (r: Run, patch: Partial<Step>): Run => ({ ...r, steps: r.steps.map((s, i) => (i === r.at ? { ...s, ...patch } : s)) });

/** What to send to the server. Steps without a finished set are left out. */
export const resultOf = (r: Run) => ({
  planned: r.planned,
  minutes: Math.min(300, Math.round(((r.ended ?? r.started) - r.started) / 60_000)),
  moves: r.steps.flatMap((s, i) => (r.log[i].length ? [{ id: s.move as MoveId, sets: r.log[i], ...(s.aim && { aim: s.aim }), ...(loadsOf(r, i).some(Boolean) && { kg: loadsOf(r, i) }) }] : [])),
});

const KEY = (uid: string) => `${PHONE_KEY}gate:${uid}`;
function load(uid: string, day: string): Run | null {
  try {
    const run = JSON.parse(localStorage.getItem(KEY(uid)) ?? "null") as Run | null;
    // Yesterday's fight is over, unless it only just ran past midnight.
    return run && (run.day === day || Date.now() - run.started < 4 * 3600_000) ? run : null;
  } catch {
    return null;
  }
}

/** The fight in progress, if any, kept in step with this phone. */
export function useRun(uid: string, day: string) {
  const [run, setRun] = useState<Run | null>(null);
  useEffect(() => setRun(load(uid, day)), [uid, day]);
  function save(next: Run | null) {
    setRun(next);
    try {
      if (next) localStorage.setItem(KEY(uid), JSON.stringify(next));
      else localStorage.removeItem(KEY(uid));
    } catch {
      // Without storage the fight still works, it just can't be picked up later.
    }
  }
  return [run, save] as const;
}
