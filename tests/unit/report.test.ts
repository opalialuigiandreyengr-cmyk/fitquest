import { describe, expect, it } from "vitest";
import type { Hero } from "@/lib/hero";
import { questsFor, type QuestDay } from "@/lib/quests";
import { reportOf, scoreTitle, weightIn } from "@/lib/report";

// 2027-01-04 is a Monday.
const hero = (startedOn = "2026-12-01") =>
  ({ startedOn, profile: { path: "vanguard", trainingDays: ["mon", "wed", "fri"], sessionMinutes: 30, healthFlags: [] }, targets: { kcal: 1800, proteinG: 100, waterMl: 2500, steps: 7000 } }) as unknown as Hero;
const saved = (day: string, done: string[], more: Partial<QuestDay> = {}): [string, QuestDay] => [day, { quests: questsFor(hero(), day), done, ...more }];
const meal = (kcal: number, proteinG: number) => ({ id: "m", foodId: "f", name: "Rice", portion: "1 cup", qty: 1, kcal, proteinG });
const report = (today: string, back: number, days: [string, QuestDay][], start?: string) => reportOf(hero(start), today, back, Object.fromEntries(days));

describe("weekly report", () => {
  it("covers Monday to Sunday", () => {
    expect(report("2027-01-06", 0, []).days.map((d) => d.when)).toEqual(["past", "past", "today", "ahead", "ahead", "ahead", "ahead"]);
    expect(report("2027-01-06", 1, []).days.map((d) => d.day)[0]).toBe("2026-12-28");
  });
  it("counts a day without a save as missed", () => {
    const r = report("2027-01-11", 1, [saved("2027-01-04", ["train", "steps", "protein", "water", "sleep"])]);
    expect(r.score).toBe(Math.round((5 / 35) * 100));
    expect(r.habits.map((h) => [h.hits, h.of])).toEqual(Array(5).fill([1, 7]));
  });
  it("never counts today's open quests against the score", () => {
    const monday = saved("2027-01-04", ["train", "steps", "protein", "water", "sleep"]);
    expect(report("2027-01-05", 0, [monday]).score).toBe(100);
    expect(report("2027-01-05", 0, [monday, saved("2027-01-05", ["sleep"])]).score).toBe(100);
    expect(report("2027-01-04", 0, []).score).toBeNull();
  });
  it("leaves out days before the hero began", () => {
    const r = report("2027-01-11", 1, [saved("2027-01-09", ["recover", "steps", "protein", "water", "sleep"])], "2027-01-09");
    expect([r.score, r.liveDays, r.planned]).toEqual([50, 2, 0]);
  });
  it("counts workouts on training days, from a gate or ticked by hand, and stretches only as moving", () => {
    const r = report("2027-01-11", 1, [saved("2027-01-04", ["train"], { workout: { minutes: 22, moves: [] } }), saved("2027-01-05", ["recover"]), saved("2027-01-06", ["train"])]);
    expect([r.workouts, r.planned, r.minutes, r.habits[0].hits]).toEqual([2, 3, 22, 3]);
  });
  it("averages only the days that were logged", () => {
    const r = report("2027-01-11", 1, [
      saved("2027-01-04", [], { meals: [meal(1000, 40), meal(800, 41)], drinks: [{ id: "a", ml: 2000 }] }),
      saved("2027-01-05", [], { meals: [meal(1400, 60)], drinks: [{ id: "b", ml: 1000 }] }),
    ]);
    expect([r.food.days, r.food.kcal, r.food.proteinG, r.water.ml]).toEqual([2, 1600, 71, 1500]);
    expect(r.empty).toBe(false);
  });
  it("names the strongest habit and one to work on, once there are three days", () => {
    const days = ["2027-01-04", "2027-01-05", "2027-01-06"].map((d) => saved(d, ["water", "steps", "protein", d < "2027-01-06" ? "sleep" : "water"]));
    const r = report("2027-01-07", 0, days);
    expect([r.best!.hits, r.focus!.id]).toEqual([3, "move"]);
    expect(report("2027-01-05", 0, days).best).toBeNull();
  });
  it("has nothing to fix in a perfect week, and no advice for an empty one", () => {
    const all = ["04", "05", "06", "07", "08", "09", "10"].map((d) => saved(`2027-01-${d}`, questsFor(hero(), `2027-01-${d}`).map((q) => q.id)));
    const r = report("2027-01-11", 1, all);
    expect([r.score, r.focus, scoreTitle(r.score!), r.counted]).toEqual([100, null, "Legendary week", 7]);
    expect(report("2027-01-11", 1, [])).toMatchObject({ empty: true, best: null, focus: null, score: 0 });
  });
  it("compares average weight with the week before only", () => {
    const week = (from: number) => Array.from({ length: 7 }, (_, i) => `2027-01-${String(from + i).padStart(2, "0")}`);
    const entries = [{ day: "2027-01-05", kg: 65 }, { day: "2027-01-13", kg: 64 }];
    expect(weightIn(entries, week(11), week(4))).toEqual({ kg: 64, change: -1 });
    expect(weightIn(entries, week(18), week(11))).toBeNull();
    expect(weightIn([entries[1]], week(11), week(4))).toEqual({ kg: 64, change: null });
  });
});
