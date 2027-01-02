import { describe, expect, it } from "vitest";
import { addWorkout, featsFrom, newRecords, noFeats, pastFrom, setsText, weekGrid, weekStart } from "@/lib/feats";
import type { QuestDay } from "@/lib/quests";

const w = (id: string, ...sets: number[]) => ({ minutes: 10, moves: [{ id, sets }] });
const past = (day: string, id: string, ...sets: number[]) => ({ day, workout: w(id, ...sets), rest: false });

describe("records", () => {
  it("keeps the best single set, with the day it was first reached", () => {
    const feats = featsFrom([past("2027-01-05", "squat", 12, 10), past("2027-01-01", "squat", 8, 12), past("2027-01-03", "squat", 9)]);
    expect(feats).toEqual({ gates: 3, minutes: 30, best: { squat: { amount: 12, day: "2027-01-01" } } });
  });
  it("counts a move done twice in one workout once, at its best", () => {
    const twice = { minutes: 5, moves: [{ id: "march", sets: [60] }, { id: "march", sets: [75, 40] }] };
    expect(addWorkout(noFeats(), twice, "2027-01-01").best.march?.amount).toBe(75);
  });
  it("only calls it a record when an earlier best was beaten", () => {
    const feats = featsFrom([past("2027-01-01", "squat", 10)]);
    expect(newRecords(feats, w("squat", 10))).toEqual([]);
    expect(newRecords(feats, w("pushup", 10))).toEqual([]);
    expect(newRecords(feats, w("squat", 9, 11))).toEqual([{ id: "squat", amount: 11, before: { amount: 10, day: "2027-01-01" } }]);
  });
  it("ignores stretches and moves that no longer exist", () => {
    expect(addWorkout(noFeats(), { minutes: 3, moves: [{ id: "child", sets: [60] }, { id: "gone", sets: [5] }, { id: "toString", sets: [5] }] }, "2027-01-01")).toEqual({ gates: 1, minutes: 3, best: {} });
  });
  it("doesn't change what it was given", () => {
    const feats = noFeats();
    addWorkout(feats, w("squat", 5), "2027-01-01");
    expect(feats).toEqual(noFeats());
  });
});

describe("history", () => {
  it("lists cleared gates newest first and marks rest days", () => {
    const day = (id: string, workout?: object) => ({ quests: [{ id }], done: [], workout }) as unknown as QuestDay;
    const list = pastFrom([["2027-01-01", day("recover", w("child", 30))], ["2027-01-02", day("train")], ["2027-01-03", day("train", w("squat", 8))]]);
    expect(list.map((p) => [p.day, p.rest])).toEqual([["2027-01-03", false], ["2027-01-01", true]]);
  });
  it("starts weeks on Monday, across a new year", () => {
    expect(weekStart("2027-01-03")).toBe("2026-12-28");
    expect(weekStart("2027-01-04")).toBe("2027-01-04");
    const grid = weekGrid("2027-01-02", 12);
    expect([grid.length, grid[0][0], grid[11][6]]).toEqual([12, "2026-10-12", "2027-01-03"]);
  });
});

describe("dumbbells", () => {
  const lift = (sets: number[], kg?: number[]) => ({ minutes: 10, moves: [{ id: "press", sets, ...(kg && { kg }) }] });
  const after = (...all: ReturnType<typeof lift>[]) => all.reduce((f, x, i) => addWorkout(f, x, `2027-01-0${i + 1}`), noFeats());
  it("puts heavier first, then more repetitions", () => {
    expect(after(lift([12, 6, 7], [8, 10, 10])).best.press).toEqual({ amount: 7, kg: 10, day: "2027-01-01" });
    const feats = after(lift([8], [10]));
    expect(newRecords(feats, lift([20], [8]))).toEqual([]);
    expect(newRecords(feats, lift([8], [10]))).toEqual([]);
    expect(newRecords(feats, lift([9], [10]))).toHaveLength(1);
    expect(newRecords(feats, lift([5], [12.5]))).toMatchObject([{ amount: 5, kg: 12.5 }]);
  });
  it("takes the first weight as a starting mark, not a record", () => {
    const feats = after(lift([12]));
    expect(newRecords(feats, lift([8], [5]))).toEqual([]);
    expect(addWorkout(feats, lift([8], [5]), "2027-01-02").best.press).toEqual({ amount: 8, kg: 5, day: "2027-01-02" });
    expect(newRecords(after(lift([8], [5])), lift([30]))).toEqual([]);
  });
  it("remembers the last dumbbell used, and keeps it when one isn't given", () => {
    expect(after(lift([8, 8, 8], [10, 12, 0]), lift([8])).load).toEqual({ press: 12 });
  });
  it("says the sets in words", () => {
    expect(setsText("press", [8, 8, 6], [10, 10, 12])).toBe("8, 8 reps at 10 kg, then 6 at 12 kg");
    expect(setsText("press", [8, 6])).toBe("8, 6 reps");
    expect(setsText("plank", [30])).toBe("30 s");
  });
});
