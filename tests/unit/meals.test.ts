import { describe, expect, it } from "vitest";
import {
  addRecent, findFoods, foodList, foodSchema, MAX_FAVORITES, MAX_OWN_FOODS, parseAmount, saveFood, setFavorite, STARTER_FOODS, usualFoods, type Food,
} from "@/lib/foods";
import type { Progress } from "@/lib/game";
import { addMeal, mealOf, proteinGoal, removeMeal, totalsOf } from "@/lib/meals";
import { setQuest, type Quest, type QuestDay } from "@/lib/quests";

const quest = (id: Quest["id"], goal?: number): Quest => ({ id, title: id, hint: "", stat: "str", xp: 20, gold: 5, ...(goal && { goal }) });
const day = (): QuestDay => ({ quests: [quest("protein", 100), quest("sleep")], done: [], drinks: [{ id: "d", ml: 250 }] });
const start: Progress = { level: 1, xp: 0, gold: 0, stats: { str: 5, end: 5, agi: 5, vit: 5, wis: 5 }, training: {} };
const food = (over: Partial<Food> = {}): Food => ({ id: "test-food", name: "Test food", portion: "1 cup", kcal: 400, proteinG: 50, ...over });
const meal = (id: string, proteinG: number) => mealOf(id, food({ proteinG }), 1);

describe("meals", () => {
  it("counts portions, and adds decimals without drift", () => {
    expect(mealOf("a", food({ kcal: 205, proteinG: 4.3 }), 1.5)).toMatchObject({ qty: 1.5, kcal: 308, proteinG: 6.5 });
    expect(totalsOf([meal("a", 0.1), meal("b", 0.2)])).toEqual({ kcal: 800, proteinG: 0.3 });
    expect(totalsOf()).toEqual({ kcal: 0, proteinG: 0 });
  });
  it("clears the protein quest once, and keeps the water log", () => {
    const a = addMeal(start, day(), meal("a", 99.9), 100)!;
    expect(a.day.done).toEqual([]);
    const b = addMeal(a.progress, a.day, meal("b", 0.1), 100)!;
    expect(b.day.done).toEqual(["protein"]);
    expect(b.progress).toMatchObject({ xp: 20, gold: 5 });
    const c = addMeal(b.progress, b.day, meal("c", 50), 100)!;
    expect(c.progress.xp).toBe(20);
    expect(c.day.drinks).toHaveLength(1);
  });
  it("ignores repeats and unknown removals, and removal takes the reward back", () => {
    const a = addMeal(start, day(), meal("a", 100), 100)!;
    expect(addMeal(a.progress, a.day, meal("a", 100), 100)).toBeNull();
    expect(removeMeal(a.progress, a.day, "zzz", 100)).toBeNull();
    const b = removeMeal(a.progress, a.day, "a", 100)!;
    expect(b.day.done).toEqual([]);
    expect(b.progress).toMatchObject({ level: 1, xp: 0, gold: 0 });
  });
  it("never pays twice when the quest was ticked by hand", () => {
    const ticked = setQuest(start, day(), "protein", true)!;
    expect(addMeal(ticked.progress, ticked.day, meal("a", 100), 100)!.progress.xp).toBe(20);
  });
  it("falls back to the hero's target for days saved before this feature", () => {
    const hero = { targets: { proteinG: 125 } } as Parameters<typeof proteinGoal>[1];
    expect(proteinGoal(day(), hero)).toBe(100);
    expect(proteinGoal({ quests: [quest("protein")], done: [] }, hero)).toBe(125);
    expect(proteinGoal(null, hero)).toBe(125);
  });
});

describe("foods", () => {
  it("has a starter list with unique ids and sensible numbers", () => {
    expect(new Set(STARTER_FOODS.map((f) => f.id)).size).toBe(STARTER_FOODS.length);
    for (const f of STARTER_FOODS) expect(foodSchema.safeParse(f).error?.issues, f.name).toBeUndefined();
  });
  it("finds foods by English or Filipino words, in any order", () => {
    const names = (text: string) => findFoods(foodList(), text).map((f) => f.name);
    expect(names("adobo chicken")).toEqual(["Chicken adobo"]);
    expect(names("KANIN")).toContain("White rice");
    expect(names("karekare")).toEqual(["Kare-kare"]);
    expect(names("kare-kare")).toEqual(["Kare-kare"]);
    expect(names("pizza")).toEqual([]);
  });
  it("puts own foods first and applies corrected numbers", () => {
    const list = foodList([food(), { ...STARTER_FOODS[0], kcal: 700 }]);
    expect(list[0]).toMatchObject({ id: "test-food", group: "mine" });
    expect(list.filter((f) => f.id === STARTER_FOODS[0].id)).toMatchObject([{ kcal: 700, group: "silog" }]);
  });
  it("replaces on save and stops at the limit", () => {
    expect(saveFood([food()], food({ kcal: 500 }))).toMatchObject([{ kcal: 500 }]);
    const full = Array.from({ length: MAX_OWN_FOODS }, (_, i) => food({ id: `f-${i}` }));
    expect(saveFood(full, food())).toBeNull();
    expect(saveFood(full, food({ id: "f-3" }))).toHaveLength(MAX_OWN_FOODS);
  });
  it("refuses impossible numbers", () => {
    const bad = (over: Partial<Food>) => !foodSchema.safeParse(food(over)).success;
    expect([bad({ kcal: 100, proteinG: 50 }), bad({ kcal: -1 }), bad({ kcal: NaN }), bad({ kcal: 3001 }), bad({ name: " " }), bad({ portion: "" })]).toEqual(Array(6).fill(true));
    expect(bad({})).toBe(false);
    expect(parseAmount("2,5")).toBe(2.5);
    expect(parseAmount("")).toBeNaN();
  });
});

describe("usual foods", () => {
  const ids = (list: { food: Food }[]) => list.map((u) => u.food.id);
  it("keeps recents newest first, once each, with the last portions", () => {
    let recent = addRecent(undefined, "rice", 1);
    recent = addRecent(recent, "fried-egg", 2);
    recent = addRecent(recent, "rice", 1.5);
    expect(recent).toEqual([{ id: "rice", qty: 1.5 }, { id: "fried-egg", qty: 2 }]);
    for (let i = 0; i < 50; i++) recent = addRecent(recent, `f-${i}`, 1);
    expect(recent).toHaveLength(30);
  });
  it("stars and unstars without repeats, up to the limit", () => {
    expect(setFavorite(["rice"], "rice", true)).toEqual(["rice"]);
    expect(setFavorite(["rice"], "taho", true)).toEqual(["rice", "taho"]);
    expect(setFavorite(["rice"], "rice", false)).toEqual([]);
    const full = Array.from({ length: MAX_FAVORITES }, (_, i) => `f-${i}`);
    expect(setFavorite(full, "rice", true)).toBeNull();
    expect(setFavorite(full, "f-1", true)).toEqual(full);
  });
  it("shows favorites once, with usual portions, and drops deleted foods", () => {
    const usual = usualFoods(foodList(), ["rice", "deleted"], [{ id: "gone", qty: 1 }, { id: "taho", qty: 1 }, { id: "rice", qty: 2 }]);
    expect(ids(usual.favorites)).toEqual(["rice"]);
    expect(usual.favorites[0].qty).toBe(2);
    expect(ids(usual.recent)).toEqual(["taho"]);
  });
});
