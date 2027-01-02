import { describe, expect, it } from "vitest";
import { BOSS_IDS, BOSS_REWARD, bossOf, bossOn, claimBoss, damageOn, hitBoss, hpLeft, isBeaten, maxHp, waiting, weekOf, type BossLog } from "@/lib/boss";
import type { QuestDay } from "@/lib/quests";

const did = (...done: string[]): QuestDay => ({ quests: [], done });
const hero = { level: 1, xp: 0, gold: 0, stats: { str: 5, end: 5, agi: 5, vit: 5, wis: 5 }, training: {} } as never;
const MON = "2027-01-04";
const play = (days: [string, QuestDay][], start?: BossLog) => days.reduce<BossLog | undefined>((log, [d, q]) => hitBoss(log, d, q), start)!;
const good = did("water", "steps", "protein");

describe("weekly boss", () => {
  it("runs Monday to Sunday and brings each boss in turn", () => {
    expect(["2027-01-03", MON, "2027-01-10", "2027-01-11"].map(weekOf)).toEqual(["2026-12-28", MON, MON, "2027-01-11"]);
    const four = ["2026-12-28", MON, "2027-01-11", "2027-01-18"].map(bossOf);
    expect(new Set(four).size).toBe(4);
    expect(bossOf("2027-01-25")).toBe(four[0]);
    expect(BOSS_IDS).toContain(bossOf("2020-01-06"));
  });
  it("hits harder on the weak spot", () => {
    expect(damageOn("dragon", did("steps", "sleep"))).toBe(20);
    expect(damageOn("dragon", did("steps", "water"))).toBe(30);
    expect(damageOn("dragon", { ...did(), minimum: true, workout: {} })).toBe(20);
  });
  it("is fairer when first met late in the week", () => {
    expect(maxHp(bossOn(undefined, MON).now)).toBe(245);
    expect(maxHp(bossOn(undefined, "2027-01-09").now)).toBe(70);
    // Someone who only opens the app on Wednesday still faces the full one.
    expect(maxHp(bossOn(play([["2027-01-03", did()]]), "2027-01-06").now)).toBe(245);
  });
  it("falls to three quests a day with the weak spot, even with a day off", () => {
    const weak = bossOf(MON) === "moth" ? did("sleep", "steps", "protein") : good;
    const log = play(Array.from({ length: 7 }, (_, i) => [`2027-01-${String(4 + i).padStart(2, "0")}`, i === 3 ? did("steps") : weak]));
    expect(isBeaten(log.now)).toBe(true);
  });
  it("takes a hit back when a quest is undone", () => {
    const log = play([[MON, good]]);
    expect(hpLeft(hitBoss(log, MON, did()).now)).toBe(245);
  });
  const beaten = (): BossLog => ({ now: { week: MON, from: MON, hits: { [MON]: 300 } } });
  it("pays once, and stays beaten after an undo", () => {
    const first = claimBoss(hero, beaten())!;
    expect(first.progress).toMatchObject({ xp: BOSS_REWARD.xp, gold: BOSS_REWARD.gold });
    expect(first.boss.trophies).toEqual({ [bossOf(MON)]: 1 });
    expect(claimBoss(hero, first.boss)).toBeNull();
    const undone = hitBoss(first.boss, MON, did());
    expect(isBeaten(undone.now)).toBe(true);
    expect(waiting(undone)).toEqual([]);
  });
  it("keeps an unclaimed reward into later weeks", () => {
    const next = bossOn(beaten(), "2027-01-12");
    expect(next).toMatchObject({ owed: [bossOf(MON)], now: { week: "2027-01-11", hits: {} } });
    const later = bossOn(next, "2027-01-26");
    expect(waiting(later)).toEqual([bossOf(MON)]);
    const paid = claimBoss(hero, later)!.boss;
    expect(paid.now.claimed).toBeUndefined();
    expect("owed" in paid).toBe(false);
  });
  it("says who got away last week, but not weeks later", () => {
    const log = play([[MON, did("steps")]]);
    expect(bossOn(log, "2027-01-11").escaped).toBe(bossOf(MON));
    expect(bossOn(log, "2027-01-18").escaped).toBeUndefined();
    expect(bossOn(bossOn(log, "2027-01-11"), "2027-01-18").escaped).toBe(bossOf("2027-01-11"));
  });
  it("never saves undefined, which the database refuses", () => {
    const logs = [bossOn(undefined, MON), bossOn(beaten(), "2027-01-11"), claimBoss(hero, beaten())!.boss, play([[MON, good], ["2027-01-11", good]])];
    for (const log of logs) expect(JSON.parse(JSON.stringify(log))).toStrictEqual(log);
  });
});
