import { describe, expect, it } from "vitest";
import { hitBoss } from "@/lib/boss";
import { canSave, tooMuch, withChanges, type Change } from "@/lib/changes";
import type { Hero } from "@/lib/hero";
import type { QuestDay } from "@/lib/quests";
import { updateStreak } from "@/lib/streak";

const DAY = "2027-01-10";
const hero = { profile: { path: "vanguard", healthFlags: [], trainingDays: ["sun"], sessionMinutes: 30 }, targets: { waterMl: 2000, proteinG: 100, steps: 6000, kcal: 1800 }, progress: { level: 1, xp: 0, gold: 0, stats: { str: 5, end: 5, agi: 5, vit: 5, wis: 5 } } } as unknown as Hero;
const drink = (id: string, ml: number): Change => ({ day: DAY, kind: "water", data: { add: { id, ml } } });
const quest = (done: boolean, id = "steps", day = DAY): Change => ({ day, kind: "quests", data: { id, done } });

describe("entries on their way", () => {
  it("shows them on top of the saved day, and clears quests like the server", () => {
    const day = withChanges(hero, DAY, null, [drink("a", 1500), drink("b", 500), quest(true)])!;
    expect([day.drinks?.length, [...day.done].sort()]).toEqual([2, ["steps", "water"]]);
    expect(withChanges(hero, DAY, day, [{ day: DAY, kind: "water", data: { remove: "b" } }])!.done).toEqual(["steps"]);
  });
  it("changes nothing once the saved day has them", () => {
    const all = [drink("a", 250), quest(true), { day: DAY, kind: "mood", data: { mood: { level: 4, note: "ok" } } }, { day: DAY, kind: "sleep", data: { sleep: { bed: "22:00", wake: "06:00" } } },
      { day: DAY, kind: "meals", data: { add: { id: "m", food: { id: "egg", name: "Egg", portion: "1", kcal: 80, proteinG: 6 }, qty: 2 } } }, { day: DAY, kind: "workout", data: { planned: 1, minutes: 5, moves: [] } }] as unknown as Change[];
    const day = withChanges(hero, DAY, null, all)!;
    expect(day.workout && day.meals?.length === 1 && day.mood?.level === 4 && day.sleep?.minutes === 480).toBe(true);
    expect(withChanges(hero, DAY, day, all)).toBe(day);
  });
  it("keeps the saved day for a change that was undone, or for another day", () => {
    expect(withChanges(hero, DAY, null, [quest(true), quest(false)])).toBeNull();
    expect(withChanges(hero, DAY, null, [quest(true, "steps", "2027-01-09")])).toBeNull();
  });
  it("stops past 6 L of water and a full food log", () => {
    expect(tooMuch({ quests: [], done: [], drinks: [{ id: "a", ml: 6000 }] })).toBeNull();
    expect(tooMuch({ quests: [], done: [], drinks: [{ id: "a", ml: 6001 }] })).toMatch(/6 L/);
    expect(tooMuch({ quests: [], done: [], meals: Array(61) } as unknown as QuestDay)).toMatch(/full/);
  });
});

describe("late entries", () => {
  it("are only taken when marked, for a real day in the last week", () => {
    expect([canSave(DAY, DAY), canSave("2027-01-09", DAY), canSave("2027-01-09", DAY, true), canSave("2027-01-03", DAY, true)]).toEqual([true, false, true, true]);
    for (const day of ["2027-01-02", "2027-01-11", "2027-02-30", "2026-12-32", "", "x"]) expect(canSave(day, DAY, true)).toBe(false);
  });
  it("can't touch a streak or boss that has moved on", () => {
    const none = { quests: [], done: [] } as QuestDay, three = { quests: [], done: ["a", "b", "c"] } as unknown as QuestDay;
    const streak = { day: DAY, counted: false, count: 2, best: 2, shields: 0, used: 0, lost: 0 };
    expect(updateStreak(hero.progress, streak, "2027-01-09", none, three)).toEqual({ progress: hero.progress, streak });
    const boss = { now: { week: "2027-01-11", from: "2027-01-11", hits: {} } };
    expect(hitBoss(boss, DAY, three)).toBe(boss);
    expect(hitBoss(boss, "2027-01-12", three).now.hits["2027-01-12"]).toBeGreaterThan(0);
  });
});
