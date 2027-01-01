import { describe, expect, it } from "vitest";
import { startingProgress, xpToNext, type Progress } from "@/lib/game";
import type { Profile } from "@/lib/profile";
import { applyReward, questsFor, setQuest, type QuestDay } from "@/lib/quests";
import { computeTargets } from "@/lib/targets";

const profile: Profile = {
  heroName: "Tester", path: "sentinel", birthDate: "1995-06-15", sex: "male",
  heightCm: 170, weightKg: 90, goalWeightKg: 70, activity: "light", experience: "new",
  equipment: [], trainingDays: ["mon", "wed", "fri"], sessionMinutes: 30, injuries: "",
  diet: "none", allergies: "", sleepTime: "23:00", wakeTime: "06:30", healthFlags: [],
};
const FRIDAY = "2027-01-01";
const SATURDAY = "2027-01-02";
const hero = (over: Partial<Profile> = {}) => {
  const p = { ...profile, ...over };
  return { profile: p, targets: computeTargets(p, FRIDAY) };
};
const fresh = (): QuestDay => ({ quests: questsFor(hero(), FRIDAY), done: [] });
const totalXp = (p: Progress) => {
  let sum = p.xp;
  for (let l = 1; l < p.level; l++) sum += xpToNext(l);
  return sum;
};

describe("daily quests", () => {
  it("trains on training days and recovers on the others", () => {
    expect(questsFor(hero(), FRIDAY)[0].id).toBe("train");
    expect(questsFor(hero(), SATURDAY)[0].id).toBe("recover");
  });
  it("uses the hero's own targets", () => {
    const titles = questsFor(hero(), FRIDAY).map((q) => q.title).join("|");
    expect(titles).toBe("Full-body training, 30 min|Walk 6,500 steps|Eat 125 g of protein|Drink 3.2 L of water|Sleep 7 hours or more");
  });
  it("keeps training gentle for health conditions", () => {
    expect(questsFor(hero({ healthFlags: ["heart"] }), FRIDAY)[0].title).toBe("Gentle movement, 30 min");
  });
});

describe("rewards", () => {
  it("clearing everything pays each quest plus the bonus and levels up", () => {
    let progress = startingProgress(profile);
    let day = fresh();
    for (const q of day.quests) ({ progress, day } = setQuest(progress, day, q.id, true)!);
    expect(progress).toMatchObject({ level: 2, xp: 40, gold: 40 }); // 120 + 20 bonus - 100
  });
  it("never pays twice, and ignores unknown quests", () => {
    const first = setQuest(startingProgress(profile), fresh(), "water", true)!;
    expect(setQuest(first.progress, first.day, "water", true)).toBeNull();
    expect(setQuest(first.progress, first.day, "nope", true)).toBeNull();
    expect(setQuest(first.progress, fresh(), "water", false)).toBeNull();
  });
  it("undo restores exactly what was there, across levels and stat points", () => {
    let progress: Progress = { ...startingProgress(profile), xp: 95, gold: 3, training: { str: 4, end: 4, vit: 4, wis: 4, agi: 0 } };
    const start = structuredClone(progress);
    let day = fresh();
    for (const q of day.quests) ({ progress, day } = setQuest(progress, day, q.id, true)!);
    expect(progress.level).toBe(2);
    expect(progress.stats.end).toBe(start.stats.end + 1);
    for (const q of day.quests) ({ progress, day } = setQuest(progress, day, q.id, false)!);
    expect(progress).toEqual(start);
  });
  it("can't be farmed by toggling in any order", () => {
    let progress = startingProgress(profile);
    let day = fresh();
    let seed = 7;
    for (let i = 0; i < 2000; i++) {
      seed = (seed * 48271) % 2147483647;
      const q = day.quests[seed % 5];
      ({ progress, day } = setQuest(progress, day, q.id, !day.done.includes(q.id))!);
      const earned = day.quests.filter((x) => day.done.includes(x.id)).reduce((s, x) => s + x.xp, 0);
      expect(totalXp(progress)).toBe(earned + (day.done.length === 5 ? 20 : 0));
    }
  });
  it("raises a stat after five quests, for heroes saved before quests existed", () => {
    let progress = startingProgress(profile);
    for (let i = 0; i < 5; i++) progress = applyReward(progress, { xp: 0, gold: 0, stat: "wis" }, 1);
    expect(progress.stats.wis).toBe(6);
    expect(progress.training?.wis).toBe(0);
  });
});
