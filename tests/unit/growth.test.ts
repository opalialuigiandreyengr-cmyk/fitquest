import { describe, expect, it } from "vitest";
import { addWorkout, noFeats, type Feats } from "@/lib/feats";
import { grow, growthOf, heavier } from "@/lib/growth";
import type { Profile } from "@/lib/profile";
import { aimFor, choicesFor, moveOf, planFor, type Feel, type Grown, type MoveId } from "@/lib/workout";

const who = { path: "vanguard", experience: "new", equipment: ["dumbbells"], sessionMinutes: 30, injuries: "", healthFlags: [], trainingDays: ["sun", "mon", "tue", "wed", "thu", "fri", "sat"], weightKg: 70, goalWeightKg: 65 } as unknown as Profile;
const DAY = "2027-01-04";
/** One workout of one move, asking for what it should. */
function train(feats: Feats, id: MoveId, sets: number[] | ((aim: number) => number[]), { feel, kg, p = who, day = DAY }: { feel?: Feel; kg?: number; p?: Profile; day?: string } = {}): Feats {
  const { amount } = aimFor(id, p.experience, feats.next ?? {}, day), did = typeof sets === "function" ? sets(amount) : sets;
  const workout = { minutes: 20, ...(feel && { feel }), moves: [{ id, sets: did, aim: { sets: 3, amount }, ...(kg && { kg: did.map(() => kg) }) }] };
  return { ...addWorkout(feats, workout, day), next: grow(feats, workout, day, p) };
}
const all = (n: number) => [n, n, n];
const now = (f: Feats, id: MoveId) => f.next![id]!.amount;

describe("workouts that get harder", () => {
  it("goes up a step after two good workouts in a row", () => {
    const one = train(noFeats(), "squat", all);
    expect(now(one, "squat")).toBe(8);
    const two = train(one, "squat", all);
    expect(two.next!.squat).toMatchObject({ amount: 9, was: 8, row: 0 });
    expect(now(train(two, "squat", all), "squat")).toBe(9);
  });
  it("goes up at once when it felt easy, and down when it was too hard", () => {
    expect(now(train(noFeats(), "squat", all, { feel: "easy" }), "squat")).toBe(9);
    expect(now(train(noFeats(), "squat", all, { feel: "hard" }), "squat")).toBe(7);
    expect(now(train(noFeats(), "squat", [8, 6, 5], { feel: "hard" }), "squat")).toBe(5);
  });
  it("forgives one bad day, and comes down after two", () => {
    const one = train(noFeats(), "squat", [8, 7, 6]);
    expect(now(one, "squat")).toBe(8);
    expect(now(train(one, "squat", [8, 7, 6]), "squat")).toBe(6);
    expect(now(train(train(one, "squat", all), "squat", [7, 7, 7]), "squat")).toBe(8);
  });
  it("counts doing more, but not one giant leap", () => {
    expect(now(train(noFeats(), "squat", all(10)), "squat")).toBe(10);
    expect(now(train(noFeats(), "squat", all(40)), "squat")).toBe(12);
    expect(now(train(noFeats(), "squat", [20, 8, 8]), "squat")).toBe(8);
  });
  it("doesn't go up for a move that was cut short", () => {
    let f = noFeats();
    for (let i = 0; i < 4; i++) f = train(f, "squat", (n) => [n], { feel: "easy" });
    expect(now(f, "squat")).toBe(8);
  });
  it("stops pushing at a limit, and never falls to nothing", () => {
    for (const id of ["squat", "plank", "steady", "press", "pullup"] as MoveId[]) {
      const p = { ...who, experience: "regular" } as Profile;
      let f = noFeats(), g = noFeats();
      for (let i = 0; i < 80; i++) { f = train(f, id, all, { feel: "easy", p }); g = train(g, id, all, { feel: "hard", p }); }
      expect(now(f, id)).toBeLessThanOrEqual(Math.max(20, moveOf(id).amount.regular * 1.6));
      expect(now(f, id)).toBeGreaterThan(moveOf(id).amount.regular);
      expect(now(g, id)).toBe(Math.ceil(moveOf(id).amount.regular / 2));
    }
  });
  it("never goes past the start with a health condition, but can be made easier", () => {
    const p = { ...who, healthFlags: ["heart"] } as unknown as Profile;
    let f = noFeats();
    for (let i = 0; i < 6; i++) f = train(f, "sitstand", (n) => all(n + 5), { feel: "easy", p });
    expect(now(f, "sitstand")).toBe(8);
    f = train(f, "sitstand", all, { feel: "hard", p });
    expect(now(f, "sitstand")).toBe(7);
    expect(now(train(f, "sitstand", all, { feel: "easy", p }), "sitstand")).toBe(8);
  });
  it("starts again from what was done with another dumbbell", () => {
    let f = train(noFeats(), "press", all, { kg: 5 });
    for (let i = 0; i < 4; i++) f = train(f, "press", all, { kg: 5, feel: "easy" });
    expect(now(f, "press")).toBe(12);
    f = train(f, "press", all(8), { kg: 6 });
    expect(f.next!.press).toMatchObject({ amount: 8, row: 1 });
    expect(f.next!.press!.was).toBeUndefined();
    expect([heavier(5), heavier(10), heavier(22.5)]).toEqual([6, 11, 25]);
  });
  it("ignores warm-ups and unknown moves, and keeps the rest", () => {
    const f = train(noFeats(), "squat", all), w = { minutes: 5, moves: [{ id: "march", sets: [60] }, { id: "gone", sets: [5], aim: { sets: 1, amount: 5 } }] };
    expect(grow(f, w, DAY, who)).toEqual(f.next);
    expect(addWorkout(f, w, DAY).next).toEqual(f.next);
  });
  it("opens harder moves for a beginner, but not with an injury", () => {
    const at = (amount: number): Grown => ({ kneepush: { amount, day: DAY, level: "new", row: 0 } });
    expect(choicesFor("push", who, at(11))).not.toContain("pushup");
    expect(choicesFor("push", who, at(12))).toContain("pushup");
    expect(aimFor("pushup", "new", at(12), DAY)).toEqual({ amount: 5, fresh: true });
    expect(choicesFor("push", { ...who, injuries: "sore wrist" }, at(12))).not.toContain("pushup");
    const g = growthOf({ next: at(11) }, { minutes: 9, feel: "easy", moves: [{ id: "kneepush", sets: all(11), aim: { sets: 3, amount: 11 } }] }, DAY, who);
    expect(g).toEqual({ changed: [{ id: "kneepush", from: 11, to: 12 }], opened: ["pushup"], soon: false });
  });
  it("starts over after a change of experience, and lower after a long break", () => {
    const next: Grown = { squat: { amount: 15, day: DAY, level: "new", row: 1 } };
    expect(aimFor("squat", "some", next, DAY).amount).toBe(12);
    expect(aimFor("squat", "new", next, "2027-01-24").amount).toBe(15);
    expect(aimFor("squat", "new", next, "2027-01-25").amount).toBe(12);
    expect(aimFor("squat", "new", { squat: { ...next.squat!, amount: 5 } }, "2027-03-01").amount).toBe(5);
  });
  it("plans with the new numbers, near the chosen time", () => {
    for (const experience of ["new", "some", "regular"] as const) for (const sessionMinutes of [15, 30, 45, 60] as const) {
      const p = { ...who, experience, sessionMinutes } as Profile, start = planFor(p, DAY);
      const next = Object.fromEntries(start.steps.filter((s) => s.aim).map((s) => [s.move, { amount: Math.round(s.amount * 1.5), day: DAY, level: experience, row: 0 }])) as Grown;
      const later = planFor(p, DAY, next);
      expect(later.minutes).toBeLessThanOrEqual(sessionMinutes * 1.3);
      // New moves may have opened, so each one is compared with itself.
      const both = later.steps.flatMap((s) => { const old = start.steps.find((x) => x.aim && x.move === s.move); return s.aim && old ? [[s, old]] : []; });
      expect(both.length).toBeGreaterThan(0);
      for (const [s, old] of both) expect(s.sets * s.amount).toBeGreaterThan(old.sets * old.amount);
      for (const s of later.steps) expect(s.aim).toEqual(s.warmup ? undefined : { sets: s.sets, amount: s.amount });
    }
  });
});
