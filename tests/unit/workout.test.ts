import { describe, expect, it } from "vitest";
import { canWin, changeStep, finishNow, resultOf, setsDone, setsLeft, skipMove, startRun, strike } from "@/components/gate-run";
import type { Progress } from "@/lib/game";
import { EQUIPMENT, HEALTH_FLAGS, PATHS, type Profile } from "@/lib/profile";
import type { QuestDay } from "@/lib/quests";
import { choicesFor, finishWorkout, moveOf, planFor, strainsIn } from "@/lib/workout";

const base = { path: "vanguard", experience: "new", equipment: [], sessionMinutes: 30, injuries: "", healthFlags: [], trainingDays: ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] } as unknown as Profile;
const DAYS = Array.from({ length: 12 }, (_, i) => `2027-01-${String(i + 1).padStart(2, "0")}`);
const paths = Object.keys(PATHS) as Profile["path"][];
const levels = ["new", "some", "regular"] as const;
/** Every mix of path, level and day for a profile. */
const plans = (over: Partial<Profile>) => paths.flatMap((path) => levels.flatMap((experience) => DAYS.map((d) => ({ p: { ...base, path, experience, ...over } as Profile, plan: planFor({ ...base, path, experience, ...over } as Profile, d) }))));

describe("today's gate", () => {
  it("always has a fair workout, with or without equipment", () => {
    for (const equipment of [[], Object.keys(EQUIPMENT)] as Profile["equipment"][]) {
      for (const { plan } of plans({ equipment })) {
        expect(plan.steps.length).toBeGreaterThanOrEqual(4);
        expect(new Set(plan.steps.filter((s) => !s.warmup).map((s) => s.move)).size).toBe(plan.steps.filter((s) => !s.warmup).length);
        for (const s of plan.steps) expect(s.amount).toBeGreaterThan(0);
      }
    }
  });
  it("only uses equipment the person has", () => {
    for (const { plan } of plans({})) for (const s of plan.steps) expect(moveOf(s.move).gear).toBeUndefined();
  });
  it("fits the chosen length", () => {
    for (const sessionMinutes of [10, 20, 30, 45, 60]) for (const { plan } of plans({ sessionMinutes })) expect(plan.minutes).toBeLessThanOrEqual(sessionMinutes + 1);
  });
  it("keeps beginners to 13 sets with the warm-up", () => {
    for (const { plan, p } of plans({ sessionMinutes: 120 })) if (p.experience === "new") expect(plan.steps.reduce((n, s) => n + s.sets, 0)).toBeLessThanOrEqual(13);
  });
  it("gives only gentle moves for every health condition", () => {
    for (const flag of Object.keys(HEALTH_FLAGS)) {
      for (const trainingDays of [base.trainingDays, []]) {
        for (const { plan } of plans({ healthFlags: [flag] as Profile["healthFlags"], equipment: ["gym"], trainingDays })) {
          expect(plan.steps.length).toBeGreaterThan(0);
          for (const s of plan.steps) expect(moveOf(s.move).gentle, `${flag} ${s.move}`).toBe(true);
        }
      }
    }
  });
  it("leaves out moves that load a hurt part, in English and Filipino", () => {
    for (const [note, part] of [["bad left knee", "knee"], ["masakit ang tuhod", "knee"], ["slipped disc", "back"], ["sakit sa likod", "back"], ["balikat", "shoulder"], ["wrist pain", "wrist"], ["sprained ankle, no jumping", "ankle"], ["right hip", "hip"]] as const) {
      expect(strainsIn(note), note).toContain(part);
      for (const { plan } of plans({ injuries: note, equipment: ["gym"] })) for (const s of plan.steps) expect(moveOf(s.move).strains, `${note} ${s.move}`).not.toContain(part);
    }
    expect(strainsIn("none, back to training")).toEqual(["back"]); // Too careful is fine.
    expect(strainsIn("")).toEqual([]);
  });
  it("stays safe when everything hurts", () => {
    const hurt = { ...base, injuries: "knee, back, shoulder, wrist, ankle, hip" } as Profile;
    for (const s of planFor(hurt, DAYS[0]).steps) expect(moveOf(s.move).strains).toEqual([]);
    expect(choicesFor("legs", hurt)).toEqual([]);
  });
  it("is the same all day, changes between days, and stretches on rest days", () => {
    expect(planFor(base, DAYS[0])).toEqual(planFor(base, DAYS[0]));
    expect(new Set(DAYS.map((d) => planFor(base, d).monster)).size).toBe(3);
    const rest = planFor({ ...base, trainingDays: [] } as unknown as Profile, DAYS[0]);
    expect(rest).toMatchObject({ kind: "recover", monster: "wisp" });
    for (const s of rest.steps) expect(moveOf(s.move).slot).toBe("stretch");
  });
});

describe("the fight", () => {
  const plan = planFor(base, DAYS[0]);
  const fresh = () => startRun(plan, DAYS[0], 0);
  it("ends after every set is done", () => {
    let r = fresh();
    for (let i = 0; i < r.planned; i++) {
      expect(["set", "rest"]).toContain(r.phase);
      r = strike(r, 1000 * i);
    }
    expect(r).toMatchObject({ phase: "won", ended: 1000 * (r.planned - 1) });
    expect(resultOf(r).moves.flatMap((m) => m.sets)).toHaveLength(r.planned);
  });
  it("skipping everything isn't a win, and skipping some still can be", () => {
    let r = fresh();
    while (r.phase !== "short" && r.phase !== "won") r = skipMove(r, 0);
    expect(r.phase).toBe("short");
    r = fresh();
    while (setsDone(r) * 2 < r.planned) { expect(canWin(r)).toBe(false); r = strike(r, 0); }
    while (r.phase !== "won") r = skipMove(r, 0);
    expect(setsLeft(r)).toBe(0);
    expect(finishNow(fresh(), 0).phase).toBe("short");
  });
  it("remembers a changed amount for the next sets", () => {
    let r = strike(fresh(), 0);
    r = strike(changeStep(r, { amount: 3 }), 0);
    expect(r.log[1]).toEqual([3]);
    expect(r.steps[1].amount).toBe(3);
  });
});

describe("rewards", () => {
  const progress: Progress = { level: 1, xp: 0, gold: 0, stats: { str: 5, end: 5, agi: 5, vit: 5, wis: 5 } };
  const day = (done: string[] = []): QuestDay => ({ quests: [{ id: "train", title: "", hint: "", stat: "str", xp: 40, gold: 10 }, { id: "sleep", title: "", hint: "", stat: "wis", xp: 20, gold: 5 }], done });
  const workout = { minutes: 20, moves: [] };
  it("pays the quest and the gate once", () => {
    const first = finishWorkout(progress, day(), workout)!;
    expect(first.progress).toMatchObject({ xp: 55, gold: 20 });
    expect(first.day).toMatchObject({ done: ["train"], workout });
    expect(finishWorkout(first.progress, first.day, workout)).toBeNull();
  });
  it("doesn't pay a quest that was already ticked", () => {
    expect(finishWorkout(progress, day(["train"]), workout)!.progress).toMatchObject({ xp: 15, gold: 10 });
  });
});
