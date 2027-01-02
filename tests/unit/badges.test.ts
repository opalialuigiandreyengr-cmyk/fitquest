import { describe, expect, it } from "vitest";
import { ALL_BADGES, countsOf, earnedBadges, moveTally, newBadges, nextBadges, noTally, tallyFrom, titleOf, wearBadge } from "@/lib/badges";
import type { Hero } from "@/lib/hero";
import type { QuestDay } from "@/lib/quests";

const day = (done: string[], quests = ["train", "steps", "protein", "water", "sleep"]) => ({ done, quests: quests.map((id) => ({ id })) }) as unknown as QuestDay;
const hero = (more: object = {}) => ({ progress: { level: 1 }, tally: noTally(), ...more }) as unknown as Hero;
const ids = (h: Hero) => earnedBadges(h).map((b) => b.id);

describe("badges", () => {
  it("have their own id and title, and get harder", () => {
    expect(ALL_BADGES.length).toBe(40);
    expect(new Set(ALL_BADGES.map((b) => b.id)).size).toBe(40);
    expect(new Set(ALL_BADGES.map((b) => b.name)).size).toBe(40);
    for (const b of ALL_BADGES) if (b.tier > 1) expect(b.at).toBeGreaterThan(ALL_BADGES.find((x) => x.family === b.family && x.tier === b.tier - 1)!.at);
  });
  it("never reward weight, calories or fasting", () => {
    expect(JSON.stringify(ALL_BADGES)).not.toMatch(/weight|kg|calor|\bfast|deficit|lose|burn/i);
  });
  it("count a day up, and exactly back down when undone", () => {
    const start = tallyFrom([day(["water"]), day(["train", "steps", "protein", "water", "sleep"]), day([], [])]);
    expect(start).toEqual({ quests: 6, full: 1, steps: 1, water: 2, protein: 1, sleep: 1 });
    const up = moveTally(start, day(["water", "sleep", "train", "protein"]), day(["water", "sleep", "train", "protein", "steps"]));
    expect(up).toEqual({ ...start, quests: 7, full: 2, steps: 2 });
    expect(moveTally(up, day(["water", "sleep", "train", "protein", "steps"]), day(["water", "sleep", "train", "protein"]))).toEqual(start);
    expect(moveTally(start, day(["water"]), day(["water"]))).toEqual(start);
    expect(moveTally(noTally(), day(["water"]), day([])).water).toBe(0);
  });
  it("come from everything the hero did", () => {
    expect(ids(hero())).toEqual([]);
    expect(ids({ ...hero(), tally: undefined })).toEqual([]);
    const done = hero({
      progress: { level: 10 }, streak: { day: "2027-01-09", counted: true, count: 6, best: 6, shields: 0, used: 0, lost: 0 },
      feats: { gates: 1, minutes: 9, best: {} }, boss: { trophies: { dragon: 3, toad: 2 } }, tally: { ...noTally(), quests: 99, water: 30 },
    });
    expect(ids(done)).toEqual(["streak-1", "streak-2", "quests-1", "gates-1", "bosses-1", "bosses-2", "water-1", "water-2", "level-1", "level-2"]);
    expect(countsOf(done)).toMatchObject({ streak: 7, bosses: 5 });
    expect(nextBadges(done)[0]).toMatchObject({ id: "quests-2", count: 99 });
  });
  it("lets only earned titles be worn, and hides one that was undone", () => {
    const one = hero({ feats: { gates: 1 } });
    expect(wearBadge(one, { title: "gates-2" })).toMatch(/haven't earned/);
    expect(wearBadge(one, { title: "nope" })).toMatch(/haven't earned/);
    const worn = { ...one, badges: wearBadge(one, { title: "gates-1" }) } as Hero;
    expect(titleOf(worn)).toBe("Gate opener");
    expect(wearBadge(worn, { title: "gates-1" })).toBeNull();
    expect(wearBadge(worn, {})).toBeNull();
    expect(wearBadge(worn, { title: null })).toEqual({ seen: [] });
    expect(titleOf({ ...worn, feats: undefined })).toBeUndefined();
  });
  it("are news once, even if undone and earned again", () => {
    const one = hero({ feats: { gates: 1 } });
    expect(newBadges(one).map((b) => b.id)).toEqual(["gates-1"]);
    const badges = wearBadge(one, { seen: ["gates-1", "gates-4"] }) as Hero["badges"];
    expect(badges).toEqual({ seen: ["gates-1"] });
    expect(newBadges({ ...one, badges })).toEqual([]);
    expect(wearBadge({ ...one, feats: undefined, badges } as Hero, { seen: ["gates-1"] })).toBeNull();
  });
});
