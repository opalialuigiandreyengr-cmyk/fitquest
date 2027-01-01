import { describe, expect, it } from "vitest";
import type { Progress } from "@/lib/game";
import type { Quest, QuestDay } from "@/lib/quests";
import { setQuest } from "@/lib/quests";
import { addDrink, removeDrink, totalMl, waterGoal } from "@/lib/water";

const quest = (id: Quest["id"], goal?: number): Quest => ({ id, title: id, hint: "", stat: "vit", xp: 15, gold: 5, ...(goal && { goal }) });
const day = (): QuestDay => ({ quests: [quest("water", 1000), quest("sleep")], done: [] });
const start: Progress = { level: 1, xp: 0, gold: 0, stats: { str: 5, end: 5, agi: 5, vit: 5, wis: 5 }, training: {} };
const drink = (id: string, ml: number) => ({ id, ml });

describe("water", () => {
  it("clears the quest once, exactly when the target is reached", () => {
    const a = addDrink(start, day(), drink("a", 750), 1000)!;
    expect(a.day.done).toEqual([]);
    expect(a.progress.xp).toBe(0);
    const b = addDrink(a.progress, a.day, drink("b", 250), 1000)!;
    expect(b.day.done).toEqual(["water"]);
    expect(b.progress.xp).toBe(15);
    const c = addDrink(b.progress, b.day, drink("c", 250), 1000)!;
    expect(c.progress.xp).toBe(15);
    expect(totalMl(c.day.drinks)).toBe(1250);
  });
  it("ignores a repeated drink or an unknown removal", () => {
    const a = addDrink(start, day(), drink("a", 500), 1000)!;
    expect(addDrink(a.progress, a.day, drink("a", 500), 1000)).toBeNull();
    expect(removeDrink(a.progress, a.day, "zzz", 1000)).toBeNull();
  });
  it("takes the reward back when undo drops below the target", () => {
    const a = addDrink(start, day(), drink("a", 1000), 1000)!;
    const b = removeDrink(a.progress, a.day, "a", 1000)!;
    expect(b.day.done).toEqual([]);
    expect(b.progress).toMatchObject({ level: 1, xp: 0, gold: 0 });
  });
  it("never pays twice when the quest was ticked by hand", () => {
    const ticked = setQuest(start, day(), "water", true)!;
    const a = addDrink(ticked.progress, ticked.day, drink("a", 1000), 1000)!;
    expect(a.progress.xp).toBe(15);
    const small = addDrink(ticked.progress, ticked.day, drink("b", 250), 1000)!;
    const undone = removeDrink(small.progress, small.day, "b", 1000)!;
    expect(undone.day.done).toEqual(["water"]);
  });
  it("uses the day's own target, or the hero's for days saved earlier", () => {
    const hero = { targets: { waterMl: 3000 } } as Parameters<typeof waterGoal>[1];
    expect(waterGoal(day(), hero)).toBe(1000);
    expect(waterGoal({ quests: [quest("water")], done: [] }, hero)).toBe(3000);
    expect(waterGoal(null, hero)).toBe(3000);
  });
});
