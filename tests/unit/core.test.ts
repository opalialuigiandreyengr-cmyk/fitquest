import { describe, expect, it } from "vitest";
import { guestList, isAllowed } from "@/lib/access";
import { ageOn, today } from "@/lib/date";
import { nextRank, plannedSleepHours, rankFor, startingProgress, xpToNext } from "@/lib/game";
import { minHealthyWeight, profileSchema, type Profile } from "@/lib/profile";
import { computeTargets, KCAL_FLOOR, MAX_DEFICIT_KCAL } from "@/lib/targets";

const DAY = "2027-01-01";
const base: Profile = {
  heroName: "Tester", path: "sentinel", birthDate: "1995-06-15", sex: "male",
  heightCm: 170, weightKg: 90, goalWeightKg: 70, activity: "light", experience: "new",
  equipment: [], trainingDays: ["mon", "wed", "fri"], sessionMinutes: 30, injuries: "",
  diet: "none", allergies: "", sleepTime: "23:00", wakeTime: "06:30", healthFlags: [],
};

describe("dates", () => {
  it("rolls over at Philippine midnight", () => {
    expect(today(new Date("2027-01-01T15:59:59Z"))).toBe("2027-01-01");
    expect(today(new Date("2027-01-01T16:00:00Z"))).toBe("2027-01-02");
  });
  it("counts age only after the birthday", () => {
    expect(ageOn("2000-06-15", "2027-06-14")).toBe(26);
    expect(ageOn("2000-06-15", "2027-06-15")).toBe(27);
  });
});

describe("targets", () => {
  it("matches a hand-worked example", () => {
    // BMR 900 + 1062.5 - 155 + 5 = 1812.5; x1.375 = 2492.2; minus 20% = 1993.75
    const t = computeTargets(base, DAY);
    expect(t).toMatchObject({ mode: "lose", maintenanceKcal: 2490, kcal: 2000, bmi: 31.1, proteinG: 125, waterMl: 3200 });
    expect(t.weeklyChangeKg).toBe(-0.45);
    expect(t.weeksToGoal).toBe(45);
  });
  it("never crosses the safety limits for any body", () => {
    for (const sex of ["male", "female"] as const)
      for (const activity of ["sedentary", "light", "moderate", "high"] as const)
        for (let heightCm = 140; heightCm <= 210; heightCm += 10)
          for (let weightKg = 40; weightKg <= 300; weightKg += 10)
            for (const birthDate of ["1940-01-01", "1970-01-01", "2005-01-01"]) {
              const t = computeTargets({ ...base, sex, activity, heightCm, weightKg, birthDate, goalWeightKg: 35 }, DAY);
              expect(t.maintenanceKcal - t.kcal).toBeLessThanOrEqual(MAX_DEFICIT_KCAL + 10);
              expect(t.kcal).toBeGreaterThanOrEqual(Math.min(KCAL_FLOOR[sex], t.maintenanceKcal));
              expect(-t.weeklyChangeKg).toBeLessThanOrEqual(weightKg * 0.0075 + 0.01);
            }
  });
  it("sets no deficit for pregnancy or eating disorder history", () => {
    for (const flag of ["pregnant", "eatingDisorder"] as const) {
      const t = computeTargets({ ...base, healthFlags: [flag] }, DAY);
      expect(t).toMatchObject({ mode: "maintain", weeksToGoal: null, seeDoctor: true });
      expect(t.kcal).toBe(t.maintenanceKcal);
    }
  });
  it("holds steady at the goal instead of gaining back a small dip", () => {
    const mode = (weightKg: number) => computeTargets({ ...base, weightKg, goalWeightKg: 70 }, DAY).mode;
    expect([71, 70.4, 70, 69, 68].map(mode)).toEqual(["lose", "maintain", "maintain", "maintain", "maintain"]);
    expect(mode(60)).toBe("gain");
  });
  it("keeps water moderate for heart and kidney conditions", () => {
    for (const flag of ["heart", "kidney"] as const)
      expect(computeTargets({ ...base, healthFlags: [flag] }, DAY).waterMl).toBe(2000);
  });
  it("lowers protein for kidney conditions", () => {
    expect(computeTargets({ ...base, healthFlags: ["kidney"] }, DAY).proteinG).toBe(60);
  });
});

describe("profile", () => {
  const error = (over: object) => profileSchema.safeParse({ ...base, ...over }).error?.issues[0].path[0];
  it("accepts a valid profile and numbers typed as text", () => {
    expect(profileSchema.parse({ ...base, weightKg: "90.5" }).weightKg).toBe(90.5);
  });
  it("rejects unsafe or broken input", () => {
    expect(error({ goalWeightKg: 50 })).toBe("goalWeightKg");
    expect(error({ birthDate: "2012-01-01" })).toBe("birthDate");
    expect(error({ birthDate: "1995-02-31" })).toBe("birthDate");
    expect(error({ weightKg: "" })).toBe("weightKg");
    expect(error({ trainingDays: [] })).toBe("trainingDays");
    expect(error({ wakeTime: "25:00" })).toBe("wakeTime");
  });
  it("accepts exactly the healthy minimum it suggests", () => {
    expect(error({ goalWeightKg: minHealthyWeight(170) })).toBeUndefined();
  });
});

describe("game", () => {
  it("ranks by level", () => {
    expect([1, 9, 10, 20, 35, 50, 75, 200].map(rankFor).join("")).toBe("EEDCBASS");
    expect(nextRank(1)).toMatchObject({ rank: "D", from: 10 });
    expect(nextRank(80)).toBeNull();
  });
  it("needs more XP each level", () => expect([1, 2, 10].map(xpToNext)).toEqual([100, 150, 550]));
  it("measures sleep across midnight", () => {
    expect(plannedSleepHours("23:00", "06:30")).toBe(7.5);
    expect(plannedSleepHours("01:00", "08:00")).toBe(7);
  });
  it("starts at level 1", () => {
    expect(startingProgress(base)).toEqual({ level: 1, xp: 0, gold: 0, stats: { str: 6, end: 7, agi: 6, vit: 8, wis: 5 } });
  });
});

describe("access", () => {
  const user = { email: "Hero@Example.com", emailVerified: true };
  it("lets in only listed, verified emails", () => {
    expect(isAllowed(user, "a@b.c, hero@example.com")).toBe(true);
    expect(isAllowed({ ...user, emailVerified: false }, "hero@example.com")).toBe(false);
    expect(isAllowed(user, "a@b.c")).toBe(false);
    expect(isAllowed(user, undefined)).toBe(false);
    expect(isAllowed(user, "*")).toBe(true);
  });
  it("is open to everyone, whatever the old list says, until it is closed", () => {
    expect(isAllowed(user, guestList({}))).toBe(true);
    expect(isAllowed(user, guestList({ ALLOWED_EMAILS: "a@b.c" }))).toBe(true);
    expect(isAllowed(user, guestList({ INVITE_ONLY: "1", ALLOWED_EMAILS: "a@b.c" }))).toBe(false);
    expect(isAllowed(user, guestList({ INVITE_ONLY: "1" }))).toBe(false);
  });
});
