import { describe, expect, it } from "vitest";
import type { Progress } from "@/lib/game";
import { applyReward } from "@/lib/quests";
import { actionSchema, AURA_IDS, AURAS, MAX_TREATS, SHIELD_PRICE, shieldsNow, shopChange, type ShopAction } from "@/lib/shop";

const DAY = "2027-01-04";
type H = Parameters<typeof shopChange>[0];
const hero = (gold: number, more: Partial<H> = {}): H => ({ progress: { level: 3, xp: 5, gold, stats: { str: 5, end: 5, agi: 5, vit: 5, wis: 5 } } as Progress, ...more });
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
/** Applies an action the way the server does. */
const run = (h: H, a: ShopAction, day = DAY): H => {
  const r = shopChange(h, day, a);
  if (typeof r === "string") throw new Error(r);
  return { ...h, ...r };
};
const movie = { do: "add", id: uuid(1), treat: { name: "Movie night", price: 150 } } as const;

describe("rewards shop", () => {
  it("sells an aura once and puts it on", () => {
    const h = run(hero(200), { do: "aura", id: uuid(9), aura: "ember" });
    expect(h.progress.gold).toBe(50);
    expect(h.shop).toMatchObject({ auras: ["ember"], wearing: "ember" });
    expect(shopChange(h, DAY, { do: "aura", id: uuid(8), aura: "ember" })).toBeNull();
  });
  it("says how much gold is missing", () => {
    for (const aura of AURA_IDS) expect(shopChange(hero(AURAS[aura].price - 7), DAY, { do: "aura", id: uuid(1), aura })).toBe("You need 7 more gold for that.");
  });
  it("wears only what is owned, and can take it off", () => {
    expect(shopChange(hero(0), DAY, { do: "wear", aura: "void" })).toContain("don't own");
    const h = run(hero(0, { shop: { auras: ["void"], wearing: "void" } }), { do: "wear", aura: null });
    expect(h.shop).toStrictEqual({ auras: ["void"] });
  });
  it("adds a shield, up to two, and never charges a retry", () => {
    const buy = (n: number) => ({ do: "shield", id: uuid(n) }) as const;
    const one = run(hero(500), buy(1));
    expect([one.progress.gold, shieldsNow(one, DAY)]).toEqual([500 - SHIELD_PRICE, 1]);
    expect(shopChange(one, DAY, buy(1))).toBeNull();
    const two = run(one, buy(2));
    expect(shieldsNow(two, DAY)).toBe(2);
    expect(shopChange(two, DAY, buy(3))).toContain("most you can hold");
  });
  it("gives a bought shield a real use", () => {
    const h = run(hero(200, { streak: { day: "2027-01-03", counted: true, count: 4, best: 4, shields: 0, used: 0, lost: 0 } }), { do: "shield", id: uuid(1) });
    // The 4th is missed, and the shield covers it on the 5th.
    expect(shieldsNow(h, "2027-01-05")).toBe(0);
    expect(shieldsNow(h, DAY)).toBe(1);
  });
  it("buys a real-life reward, and undoes it the same day only", () => {
    const h = run(run(hero(200), movie), { do: "treat", id: uuid(2), treat: uuid(1) });
    expect(h.progress.gold).toBe(50);
    expect(h.shop!.treats).toHaveLength(1);
    expect(shopChange(h, DAY, { do: "treat", id: uuid(2), treat: uuid(1) })).toBeNull();
    expect(run(h, { do: "undo", id: uuid(2) })).toMatchObject({ progress: { gold: 200 }, shop: { receipts: [] } });
    expect(shopChange(h, "2027-01-05", { do: "undo", id: uuid(2) })).toContain("bought today");
  });
  it("doesn't refund auras or shields", () => {
    const h = run(hero(200), { do: "shield", id: uuid(3) });
    expect(shopChange(h, DAY, { do: "undo", id: uuid(3) })).toContain("Only a real-life reward");
  });
  it("keeps the shelf and the history short", () => {
    let h = hero(1e6);
    for (let i = 0; i < MAX_TREATS; i++) h = run(h, { ...movie, id: uuid(100 + i) });
    expect(shopChange(h, DAY, movie)).toContain("Remove one first");
    for (let i = 0; i < 40; i++) h = run(h, { do: "treat", id: uuid(200 + i), treat: uuid(100) });
    expect(h.shop!.receipts).toHaveLength(30);
  });
  it("checks names and prices", () => {
    const ok = (treat: object) => actionSchema.safeParse({ do: "add", id: uuid(1), treat }).success;
    expect([{ name: "Spa", price: 10 }, { name: "S", price: 50 }, { name: "Spa", price: 5 }, { name: "Spa", price: 10.5 }, { name: "Spa", price: -50 }, { name: "Spa", price: 1e5 }].map(ok)).toEqual([true, false, false, false, false, false]);
  });
  it("can't make free gold by undoing a quest after spending", () => {
    const quest = { xp: 20, gold: 5 };
    const spent = { ...applyReward(hero(0).progress, quest, 1), gold: 0 };
    const undone = applyReward(spent, quest, -1);
    expect(undone.gold).toBe(-5);
    expect(applyReward(undone, quest, 1).gold).toBe(0);
  });
});
