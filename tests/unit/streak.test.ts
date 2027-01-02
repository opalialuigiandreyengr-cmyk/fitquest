import { describe, expect, it } from "vitest";
import type { Progress } from "@/lib/game";
import { setQuest, type QuestDay } from "@/lib/quests";
import { dayCounts, setMinimum, streakNow, streakOn, updateStreak, type Streak } from "@/lib/streak";

const s = (over: Partial<Streak> = {}): Streak => ({ day: "2027-01-10", counted: false, count: 0, best: 0, shields: 0, used: 0, lost: 0, ...over });
const day = (done: number, minimum = false): QuestDay => ({ quests: [], done: Array.from({ length: done }, (_, i) => `q${i}`), minimum });
const progress: Progress = { level: 1, xp: 80, gold: 0, stats: { str: 5, end: 5, agi: 5, vit: 5, wis: 5 } };

describe("streak", () => {
  it("counts a day with 3 quests or the minimum quest", () => {
    expect([null, day(0), day(2), day(3), day(0, true)].map(dayCounts)).toEqual([false, false, false, true, true]);
  });
  it("grows day by day, across months", () => {
    expect(streakOn(s({ day: "2027-01-31", counted: true, count: 4, best: 4 }), "2027-02-01")).toMatchObject({ count: 5, best: 5, counted: false });
  });
  it("earns a shield every 7 days, at most 2", () => {
    expect(streakNow(s({ counted: true, count: 6 })).shields).toBe(1);
    expect(streakNow(s({ counted: true, count: 7 })).shields).toBe(0);
    expect(streakNow(s({ counted: true, count: 20, shields: 2 })).shields).toBe(2);
  });
  it("shields cover missed days by themselves", () => {
    expect(streakOn(s({ counted: true, count: 8, shields: 2 }), "2027-01-12")).toMatchObject({ count: 9, shields: 1, used: 1 });
    expect(streakOn(s({ count: 9, shields: 2 }), "2027-01-12")).toMatchObject({ count: 9, shields: 0, used: 2 });
    // A shield earned on the last good day can cover the next one.
    expect(streakOn(s({ counted: true, count: 6 }), "2027-01-12")).toMatchObject({ count: 7, shields: 0, used: 1 });
  });
  it("ends when there aren't enough shields, and doesn't waste them", () => {
    expect(streakOn(s({ counted: true, count: 9, best: 12, shields: 1 }), "2027-01-20")).toMatchObject({ count: 0, lost: 10, best: 12, shields: 1, used: 0 });
  });
  it("remembers a lost streak until a day counts", () => {
    const lost = streakOn(s({ counted: true, count: 9 }), "2027-01-13");
    expect(streakOn(lost, "2027-01-20")).toMatchObject({ lost: 10, count: 0 });
    expect(streakOn({ ...lost, counted: true }, "2027-01-14")).toMatchObject({ lost: 0, count: 1 });
  });
  it("is the same however late it is worked out, and ignores a clock that went back", () => {
    const late = streakOn(s({ counted: true, count: 8, shields: 2 }), "2027-01-13");
    expect(late).toMatchObject({ count: 9, shields: 0, used: 2 });
    expect(streakOn(late, "2027-01-12")).toBe(late);
  });
  it("starts cleanly for heroes from before streaks", () => {
    expect(streakNow({ ...streakOn(undefined, "2027-01-10"), counted: true })).toMatchObject({ count: 1, best: 1 });
  });
});

describe("streak rewards", () => {
  it("pays a comeback once, and undoing takes it back exactly", () => {
    const saved = s({ count: 0, lost: 5 });
    const on = updateStreak(progress, saved, "2027-01-10", day(2), day(3));
    expect(on.progress).toMatchObject({ level: 2, xp: 10, gold: 10 });
    expect(updateStreak(on.progress, on.streak, "2027-01-10", day(3), day(4)).progress).toBe(on.progress);
    const off = updateStreak(on.progress, on.streak, "2027-01-10", day(3), day(2));
    expect(off.progress).toMatchObject({ level: 1, xp: 80, gold: 0 });
    expect(off.streak).toEqual(saved);
  });
  it("gives no comeback for short streaks or normal days", () => {
    expect(updateStreak(progress, s({ lost: 2 }), "2027-01-10", day(2), day(3)).progress).toBe(progress);
    expect(updateStreak(progress, s({ count: 5 }), "2027-01-10", day(2), day(3)).progress).toBe(progress);
  });
  it("the minimum quest pays once and is separate from the five", () => {
    const first = setMinimum(progress, day(1), true)!;
    expect(first.progress.xp).toBe(90);
    expect(first.day.done).toHaveLength(1);
    expect(setMinimum(first.progress, first.day, true)).toBeNull();
    expect(setMinimum(first.progress, first.day, false)!.progress).toMatchObject({ xp: 80 });
    expect(setQuest(first.progress, first.day, "nope", true)).toBeNull();
  });
});
