import { describe, expect, it } from "vitest";
import { bmiOf, goalOf, healthyWeights, journeyOf, rangeOf, showsBmi, trainingStyle, turnsAround } from "@/lib/body";
import { goalMismatch, profileSchema, STEP_SCHEMAS } from "@/lib/profile";
import { computeTargets } from "@/lib/targets";
import { planFor } from "@/lib/workout";

const base = {
  heroName: "Ryu", path: "sentinel", birthDate: "1995-06-15", sex: "male", heightCm: 170, weightKg: 90, goalWeightKg: 70, activity: "light",
  experience: "new", equipment: [], trainingDays: ["mon"], sessionMinutes: 30, injuries: "", diet: "none", allergies: "", sleepTime: "23:00", wakeTime: "06:30", healthFlags: [],
} as const;
const profile = (over: object) => profileSchema.parse({ ...base, ...over });
const issue = (over: object) => profileSchema.safeParse({ ...base, ...over }).error?.issues[0];

describe("body status", () => {
  it("works out BMI", () => expect([bmiOf(90, 170), bmiOf(60, 170), bmiOf(50, 170)]).toEqual([31.1, 20.8, 17.3]));
  it("uses the ranges for Asian adults", () => {
    expect([18.4, 18.5, 22.9, 23, 24.9, 25, 40].map((b) => rangeOf(b).id)).toEqual(["under", "healthy", "healthy", "over", "over", "obese", "obese"]);
  });
  it("suggests only weights that its own ranges call healthy", () => {
    for (let h = 120; h <= 230; h++) {
      const { min, max } = healthyWeights(h);
      expect([rangeOf(bmiOf(min, h)).id, rangeOf(bmiOf(max, h)).id]).toEqual(["healthy", "healthy"]);
      expect(rangeOf(bmiOf(max + 0.4, h)).id).toBe("over");
    }
  });
  it("is hidden where the number misleads or harms", () => {
    expect([["pregnant"], ["eatingDisorder"], ["heart"], []].map((healthFlags) => showsBmi({ healthFlags } as never))).toEqual([false, false, true, true]);
  });
});

describe("main goal", () => {
  it("guesses for heroes who never chose", () => {
    expect([70, 90, 100].map((goalWeightKg) => goalOf(profile({ goalWeightKg })))).toEqual(["lose", "fit", "muscle"]);
    expect(goalOf(profile({ goal: "muscle" }))).toBe("muscle");
  });
  it("is asked for in the form, but old profiles still save", () => {
    expect(STEP_SCHEMAS[1].safeParse(base).error?.issues[0].path[0]).toBe("goal");
    expect(issue({})).toBeUndefined();
  });
  it("refuses a goal weight that says the opposite", () => {
    expect(issue({ goal: "lose", goalWeightKg: 100 })?.message).toContain("below 90 kg");
    expect(goalMismatch(profile({ goal: "fit", goalWeightKg: 70 }), true)).toContain("close to 90 kg");
    expect(goalMismatch(profile({ goal: "fit", goalWeightKg: 90 }), true)).toBeNull();
    expect(issue({ goal: "muscle", goalWeightKg: 80 })).toBeUndefined();
  });
  it("lets someone who reached the goal still edit, but not set a goal already reached", () => {
    const done = { goal: "lose", weightKg: 69.5, goalWeightKg: 70 } as const;
    expect(issue(done)).toBeUndefined();
    expect(goalMismatch(done, true)).toContain("below 69.5 kg");
  });
  it("never helps someone underweight lose more", () => {
    expect(issue({ goal: "lose", weightKg: 50, goalWeightKg: 54 })).toMatchObject({ path: ["goal"] });
  });
  it("doesn't argue with the scale in pregnancy", () => expect(issue({ goal: "lose", goalWeightKg: 95, healthFlags: ["pregnant"] })).toBeUndefined());
  it("keeps the calories steady for staying fit, even when the weight drifts", () => {
    for (const goalWeightKg of [85, 95]) expect(computeTargets(profile({ goal: "fit", goalWeightKg }), "2027-01-04")).toMatchObject({ mode: "maintain", weeklyChangeKg: 0 });
  });
  it("decides the training, unless health comes first", () => {
    expect(trainingStyle(profile({ goal: "muscle", goalWeightKg: 80 }))).toBe("gain");
    expect(trainingStyle(profile({ goal: "lose" }))).toBe("lose");
    expect(trainingStyle(profile({ goal: "muscle", healthFlags: ["heart"] }))).toBe("maintain");
    expect(planFor(profile({ goal: "muscle", goalWeightKg: 80 }), "2027-01-04").goal).toBe("gain");
  });
});

describe("the way to the goal", () => {
  it("measures both directions", () => {
    expect([journeyOf(90, 80, 70), journeyOf(60, 65, 70), journeyOf(90, 95, 70), journeyOf(90, 60, 70)]).toEqual([0.5, 0.5, 0, 1]);
  });
  it("starts again only when the goal turns around", () => {
    expect(turnsAround(90, 75, 80)).toBe(true);
    expect(turnsAround(90, 75, 69)).toBe(false);
    expect(turnsAround(60, 60, 55)).toBe(false);
  });
});
