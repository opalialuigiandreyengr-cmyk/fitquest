import { describe, expect, it } from "vitest";
import type { Hero } from "@/lib/hero";
import { questsFor, type QuestDay } from "@/lib/quests";
import { reportOf } from "@/lib/report";
import { readTips, tipFacts, tipsMessages } from "@/lib/tips";

// 2027-01-04 is a Monday.
const hero = (healthFlags: string[] = []) =>
  ({
    startedOn: "2026-12-01", profile: { heroName: "SECRETNAME", path: "vanguard", sex: "male", trainingDays: ["mon", "wed", "fri"], sessionMinutes: 30, healthFlags, injuries: "SECRETKNEE", weightKg: 83.7, goalWeightKg: 74.3 },
    targets: { kcal: 1834, proteinG: 110, waterMl: 2500, steps: 7000 },
  }) as unknown as Hero;
const day = (d: string, done: string[]): [string, QuestDay] => [d, {
  quests: questsFor(hero(), d), done, drinks: [{ id: "a", ml: 2000 }], meals: [{ id: "m", foodId: "f", name: "SECRETFOOD", portion: "1", qty: 1, kcal: 1777, proteinG: 60 }],
  sleep: { bed: "23:41", wake: "05:11", minutes: 330 }, mood: { level: 1, note: "SECRETMOOD" },
}];
const week = Object.fromEntries([day("2027-01-04", ["steps", "water"]), day("2027-01-05", ["steps", "water", "recover"]), day("2027-01-06", ["steps", "water", "protein"])]);
const facts = (flags: string[] = [], days = week) => tipFacts(reportOf(hero(flags), "2027-01-07", 0, days), null, hero(flags));
const read = (good: string, next: string, flags: string[] = []) => readTips(JSON.stringify({ good, next }), facts(flags)!, hero(flags));
const GOOD = "You walked on 3 of 3 days. That is a real rhythm.", NEXT = "Put your phone away 30 minutes before bed tonight.";

describe("what the AI is told about a week", () => {
  it("is totals only", () => {
    expect(facts()).toEqual(expect.arrayContaining(["Steps: cleared on 3 of 3 days", "Water: 2 L a day on average, goal 2.5 L", "Sleep: 5 h 30 min a night on average, goal 7 h", "Protein: 60 g a day on average, goal 110 g", "Habit to work on: Sleep"]));
    for (const flags of [[], ["heart"], ["kidney"], ["pregnant"], ["eatingDisorder"], ["diabetes"]]) {
      expect(JSON.stringify(tipsMessages(facts(flags)!, true)[1])).not.toMatch(/SECRET|83|74|1834|1777|kcal|23:41|05:11|mood|heart|kidney|pregnan|disorder|diabet/i);
    }
  });
  it("waits for three days and a cleared quest", () => {
    expect(tipFacts(reportOf(hero(), "2027-01-05", 0, week), null, hero())).toBeNull();
    expect(facts([], {})).toBeNull();
  });
  it("never asks for more water or protein where a doctor may limit it", () => {
    expect(facts(["heart"])!.join()).not.toMatch(/water/i);
    expect(facts(["kidney"])!.join()).not.toMatch(/water|protein/i);
    expect(facts(["eatingDisorder"])!.join()).not.toMatch(/protein/i);
  });
  it("compares with a whole week before, and knows a perfect week", () => {
    const all = Object.fromEntries(Object.keys(week).concat("2027-01-07", "2027-01-08", "2027-01-09", "2027-01-10").map((d) => day(d, questsFor(hero(), d).map((q) => q.id))));
    const at = (back: number) => reportOf(hero(), "2027-01-18", back, all);
    expect(tipFacts(at(2), at(3), hero())![0]).toBe("Daily quests cleared: 100%, the week before 0%");
    expect(tipFacts(at(2), null, hero())!.at(-1)).toMatch(/none, every quest/);
  });
});

describe("the AI's answer", () => {
  it("is used when it keeps to the rules, also wrapped in other text", () => {
    expect(read(GOOD, NEXT)).toEqual({ good: GOOD, next: NEXT });
    expect(readTips(`<think>{}</think>Here:\n\`\`\`json\n${JSON.stringify({ good: `**${GOOD}**`, next: NEXT })}\n\`\`\``, facts()!, hero())).toEqual({ good: GOOD, next: NEXT });
  });
  it("is refused when it isn't usable", () => {
    for (const a of ["", "Great week!", "{}", '{"good":"Nice work there.","next":5}', '{"good":"","next":""}']) expect(readTips(a, facts()!, hero())).toBeNull();
    expect(read(GOOD, "x".repeat(400))).toBeNull();
  });
  it("is refused when it makes a number up", () => {
    expect(read("You walked on 6 of 7 days.", NEXT)).toBeNull();
    expect(read(GOOD, "Walk 12,000 steps tomorrow morning.")).toBeNull();
    expect(read(GOOD, "Drink a 500 ml bottle with lunch.")).not.toBeNull();
  });
  it("is refused when it talks about weight, calories or anything risky", () => {
    for (const bad of ["Eat 30 fewer calories at dinner.", "This helps you lose weight quickly.", "Skip breakfast on busy days.", "Try fasting until noon.", "Take a supplement with lunch.", "Train twice to make up for it.", "See www.example.com for more."]) expect(read(GOOD, bad)).toBeNull();
    expect(read(GOOD, "Lift your weights after breakfast.")).not.toBeNull();
  });
  it("is calmer with a health condition", () => {
    expect(read(GOOD, "Go harder on your next walk.", ["diabetes"])).toBeNull();
    expect(read(GOOD, "Drink a glass of water after waking up.", ["heart"])).toBeNull();
    expect(read(GOOD, NEXT, ["heart"])).not.toBeNull();
  });
});
