import { describe, expect, it } from "vitest";
import { fullCopy } from "@/lib/export";
import type { Hero } from "@/lib/hero";
import { cleanHero, partsOf, readCopy, type Copy } from "@/lib/restore";
import { KCAL_FLOOR } from "@/lib/targets";

const NOW = Date.parse("2027-01-10T04:00:00Z"), TODAY = "2027-01-10";
const u = (n: number) => `3f0c1f0e-7f5b-4a53-9a51-${String(n).padStart(12, "0")}`;
const profile = { heroName: "Ryu", path: "vanguard", birthDate: "1995-06-15", sex: "male", heightCm: 170, weightKg: 70, goalWeightKg: 62, goal: "lose", activity: "light", experience: "new", equipment: ["dumbbells"], trainingDays: ["mon"], sessionMinutes: 30, injuries: "", diet: "none", allergies: "", sleepTime: "23:00", wakeTime: "06:30", healthFlags: [] };
const hero = {
  profile, targets: { kcal: 300 }, progress: { level: 7, xp: 120, gold: -20, stats: { str: 9, end: 5, agi: 6, vit: 8, wis: 5 }, training: { str: 2 } },
  startWeightKg: 74, startedOn: "2026-12-01", goalFromKg: 75,
  streak: { day: "2027-01-09", counted: true, count: 6, best: 9, shields: 1, used: 0, lost: 0 },
  boss: { now: { week: "2027-01-04", from: "2027-01-04", hits: { "2027-01-09": 40 } }, owed: ["moth"], trophies: { dragon: 2 }, escaped: "toad" },
  foods: [{ id: "my-lugaw", name: "Lugaw", portion: "1 bowl", kcal: 200, proteinG: 5 }], favoriteFoods: ["rice"], recentFoods: [{ id: "rice", qty: 1.5 }],
  feats: { gates: 3, minutes: 60, best: { goblet: { amount: 10, day: "2027-01-02", kg: 8 } }, load: { goblet: 8 }, next: { goblet: { amount: 9, day: "2027-01-02", level: "new", row: 1, was: 8 } } },
  measured: [{ day: "2027-01-03", waist: 88.5 }], fasting: { now: { start: NOW - 3_600_000, hours: 14 }, past: [{ start: NOW - 90_000_000, hours: 12, end: NOW - 46_000_000 }] },
  tally: { quests: 90, full: 3, steps: 8, water: 20, protein: 11, sleep: 14 }, badges: { title: "water-1", seen: ["water-1", "streak-1"] }, story: { read: 3 }, look: { body: "woman", theme: "pink" },
  shop: { auras: ["jade"], wearing: "jade", blades: ["kalis"], outfits: [], treats: [{ id: u(1), name: "Movie night", price: 150 }], receipts: [{ id: u(2), name: "Jade aura", price: 150, day: "2027-01-02" }] },
};
const day = {
  quests: [{ id: "water", title: "Drink", hint: "", stat: "vit", xp: 15, gold: 5, goal: 2500 }], done: ["water"], minimum: true, rest: true, drinks: [{ id: u(3), ml: 500 }],
  meals: [{ id: u(4), foodId: "rice", name: "White rice", portion: "1 cup", qty: 2, kcal: 410, proteinG: 8 }], sleep: { bed: "23:00", wake: "06:30", minutes: 450 },
  acts: [{ id: "00000000-0000-4000-8000-000000000001", type: "run" as const, minutes: 30, km: 5, gps: { start: 1, secs: 1800, splits: [360], route: "_p~iF~ps|U" } }], active: 30,
  mood: { level: 4, note: "Masaya ñ" }, workout: { minutes: 20, moves: [{ id: "goblet", sets: [8, 10], kg: [5, 5] }] },
};
const records = { hero, days: { "2027-01-09": day, "2027-01-01": { quests: [], done: [] } }, weights: [{ day: "2027-01-02", kg: 70.4 }], chats: [{ title: "Kumusta", at: NOW - 1000, messages: [{ id: u(5), role: "user", text: "Kumusta" }] }] };
let n = 100;
const read = (change: object = {}) => readCopy(fullCopy({ ...records, ...change } as never, TODAY), NOW, () => u(n++));

describe("loading a full copy", () => {
  it("brings back everything that was saved", () => {
    const copy = read() as Copy, { targets: _, ...rest } = hero;
    const { targets, ...got } = copy.hero;
    expect(got).toEqual(rest);
    expect(copy.days).toEqual(records.days);
    expect(copy.weights).toEqual(records.weights);
    expect(copy.chats[0]).toMatchObject({ at: NOW - 1000, messages: records.chats[0].messages });
    expect([copy.skipped, copy.savedOn]).toEqual([0, TODAY]);
    expect(targets.kcal).toBeGreaterThanOrEqual(KCAL_FLOOR.male);
  });
  it("refuses other files, newer copies and unusable profiles", () => {
    const say = (text: string) => readCopy(text, NOW, () => u(1));
    for (const text of ["", "Date,Water\n", "null", "[]", "{}", '{"app":"Other","version":1,"hero":{}}']) expect(say(text)).toMatch(/isn't a full copy/);
    expect(say('{"app":"FitQuest","version":2,"hero":{}}')).toMatch(/newer/);
    expect(read({ hero: { ...hero, profile: { ...profile, birthDate: "2015-01-01" } } })).toMatch(/damaged/);
    expect(read({ hero: { ...hero, progress: { ...hero.progress, level: "9" } } })).toMatch(/damaged/);
  });
  it("leaves out bad and future entries, and counts them", () => {
    const copy = read({
      days: { ...records.days, "2027-01-11": day, "not-a-day": day, "2027-02-31": day, "2027-01-05": { ...day, drinks: [{ id: "a", ml: 3000 }, { id: "b", ml: 3000 }, { id: "c", ml: 500 }] } },
      weights: [...records.weights, { day: "2027-01-03", kg: 4 }], chats: [{ at: "x" }, null],
    }) as Copy;
    expect(Object.keys(copy.days)).toEqual(Object.keys(records.days));
    expect([copy.weights.length, copy.chats.length, copy.skipped]).toEqual([1, 0, 7]);
  });
  it("never takes more than it knows from the file", () => {
    const got = cleanHero({ ...hero, email: "x", badges: { title: "nope-9", seen: ["nope-9", "water-1"] }, tally: { quests: "many" }, reminders: { on: true }, private: { key: 1 }, shop: { ...hero.shop, auras: ["jade", "nope"], blade: "moon" }, feats: { ...hero.feats, best: { ...hero.feats.best, gone: { amount: 1, day: TODAY } } } }, NOW)!;
    expect(Object.keys(got)).not.toEqual(expect.arrayContaining(["email"]));
    expect(got).not.toHaveProperty("reminders");
    expect(got).not.toHaveProperty("private");
    expect(got).not.toHaveProperty("tally");
    expect(got.badges).toEqual({ seen: ["water-1"] });
    expect(got.shop).toMatchObject({ auras: ["jade"], wearing: "jade" });
    expect(got.shop).not.toHaveProperty("blade");
    expect(Object.keys(got.feats!.best)).toEqual(["goblet"]);
  });
  it("keeps the safety limits", () => {
    // Real copy of someone who weighed in under the healthy range: loads, but never with a goal that low.
    const low = cleanHero({ ...hero, profile: { ...profile, weightKg: 50, goalWeightKg: 45 } }, NOW)!;
    expect(low.profile.goalWeightKg).toBeGreaterThanOrEqual(53.4);
    expect(low.targets.mode).toBe("gain");
    const past = cleanHero({ ...hero, profile: { ...profile, weightKg: 58, goalWeightKg: 62 } }, NOW)!;
    expect(past.profile.weightKg).toBe(58);
    const flagged = cleanHero({ ...hero, profile: { ...profile, healthFlags: ["diabetes"] } }, NOW)!;
    expect(flagged.fasting).not.toHaveProperty("now");
    expect(cleanHero({ ...hero, fasting: { now: { start: NOW - 20 * 3_600_000, hours: 16 } } }, NOW)!.fasting).not.toHaveProperty("now");
  });
  it("loads a hero from the first version, which had almost nothing", () => {
    const { goal: _, ...old } = profile;
    const got = cleanHero({ profile: old, progress: { level: 1, xp: 0, gold: 0, stats: hero.progress.stats }, startWeightKg: 70, startedOn: "2026-12-01" } as unknown as Hero, NOW)!;
    expect(Object.keys(got).sort()).toEqual(["profile", "progress", "startWeightKg", "startedOn", "targets"]);
  });
  it("splits days into parts without losing any", () => {
    const days = Object.fromEntries(Array.from({ length: 400 }, (_, i) => [String(i), day])) as never;
    const parts = partsOf(days);
    expect(parts.length).toBe(3);
    expect(Object.assign({}, ...parts)).toEqual(days);
    expect(partsOf(days, 999, 10_000).length).toBeGreaterThan(20);
    expect(partsOf({})).toEqual([]);
  });
});
