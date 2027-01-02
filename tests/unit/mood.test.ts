import { describe, expect, it } from "vitest";
import { coachMessages } from "@/lib/coach";
import type { Hero } from "@/lib/hero";
import { isHeavyWeek, moodLabel, moodPatterns, setMood } from "@/lib/mood";
import type { QuestDay } from "@/lib/quests";

const day = (level: number, more: Partial<QuestDay> = {}) => ({ quests: [], done: [], mood: { level }, ...more }) as QuestDay;
const slept = (minutes: number) => ({ sleep: { bed: "", wake: "", minutes } });

describe("mood", () => {
  it("saves, changes and removes without leaving anything behind", () => {
    const empty = { quests: [], done: [] } as QuestDay;
    const a = setMood(empty, { level: 4, note: "  Long walk " })!;
    expect(a.mood).toEqual({ level: 4, note: "Long walk" });
    expect(setMood(a, { level: 4, note: "Long walk" })).toBeNull();
    expect(setMood(a, { level: 4, note: "" })!.mood).toStrictEqual({ level: 4 });
    expect(setMood(a, { level: 2 })!.mood).toEqual({ level: 2, note: "Long walk" });
    expect(setMood(a, { note: "Rain" })!.mood).toEqual({ level: 4, note: "Rain" });
    expect(setMood(empty, { note: "No mood yet" })).toBeNull();
    expect(setMood(a, null)).toStrictEqual(empty);
    expect(setMood(empty, null)).toBeNull();
  });
  it("finds a clear link with sleep", () => {
    const days = [day(5, slept(450)), day(4, slept(420)), day(4, slept(480)), day(2, slept(300)), day(3, slept(360)), day(2, slept(400))];
    expect(moodPatterns(days).found).toMatchObject([{ id: "sleep", days: 6 }]);
  });
  it("stays quiet with too few days, or a small gap", () => {
    expect(moodPatterns([day(5, slept(450)), day(1, slept(300))])).toEqual({ compared: false, found: [] });
    const flat = [1, 2, 3].flatMap(() => [day(3, slept(450)), day(3, slept(300))]);
    expect(moodPatterns(flat)).toEqual({ compared: true, found: [] });
  });
  it("leaves out nights that weren't logged, and counts stretches as rest", () => {
    const rest = { quests: [{ id: "recover" }], workout: { minutes: 10, moves: [] } } as unknown as Partial<QuestDay>;
    const days = [day(5, { done: ["train"] }), day(5, { done: ["train"] }), day(5, { done: ["train"] }), day(2, rest), day(2, rest), day(2, rest)];
    expect(moodPatterns(days).found.map((p) => [p.id, p.with, p.without])).toEqual([["train", 5, 2]]);
  });
  it("notices a heavy week", () => {
    expect([isHeavyWeek([1, 2, 2, 5, 1]), isHeavyWeek([1, 2, 2, 5])]).toEqual([true, false]);
    expect([1, 3.4, 5].map(moodLabel)).toEqual(["Rough", "Okay", "Great"]);
  });
  it("never reaches the coach", () => {
    const hero = { profile: { goal: "fit", weightKg: 60, goalWeightKg: 60, activity: "light", experience: "new", trainingDays: [], sessionMinutes: 30, equipment: [], diet: "none", healthFlags: [] }, targets: {} } as unknown as Hero;
    const sent = JSON.stringify(coachMessages({ share: "today", logged: [], messages: [{ role: "user", content: "hi" }] }, hero, day(1, { mood: { level: 1, note: "secret note" } })));
    expect(sent).not.toMatch(/secret note|mood/i);
  });
});
