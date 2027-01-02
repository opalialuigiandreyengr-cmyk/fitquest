import { describe, expect, it } from "vitest";
import { dailySheet, daysIn, fullCopy, plain, sizeText, type Records } from "@/lib/export";

const records = (more: Partial<Records> = {}, healthFlags: string[] = []) => ({
  hero: { profile: { healthFlags }, measured: [{ day: "2027-01-03", waist: 88.5 }] },
  days: {
    "2027-01-02": {
      quests: [{ id: "water" }, { id: "sleep" }], done: ["water"], drinks: [{ id: "a", ml: 500 }, { id: "b", ml: 250 }],
      meals: [{ name: 'Lugaw, "special"', qty: 2, kcal: 300.4, proteinG: 8.25 }], sleep: { bed: "23:00", wake: "06:30", minutes: 450 },
      mood: { level: 4, note: "=SUM(A1)\nñ" }, workout: { minutes: 20, moves: [{ id: "goblet", sets: [8, 10], kg: [5, 5] }, { id: "plank", sets: [30] }, { id: "gone", sets: [1] }] },
    },
    "2027-01-01": { quests: [], done: [] },
  },
  weights: [{ day: "2026-12-31", kg: 64 }],
  chats: [], ...more,
}) as unknown as Records;

describe("data export", () => {
  it("lists days with something in them, oldest first", () => {
    expect(daysIn(records())).toEqual(["2026-12-31", "2027-01-02", "2027-01-03"]);
  });
  it("writes one row a day that spreadsheets read safely", () => {
    const sheet = dailySheet(records());
    expect(sheet.startsWith("\uFEFFDate,Quests cleared")).toBe(true);
    expect(sheet).toContain('2027-01-02,1,2,750,300,');
    expect(sheet).toContain('"Lugaw, ""special"" x2",,7.5,23:00,06:30,4,Good,"\'=SUM(A1)\nñ",20,');
    expect(sheet).toContain('"Goblet squat 8 at 5 kg, 10 at 5 kg; Plank 30 s; gone 1"');
    expect(sheet).toMatch(/\r\n2026-12-31,+64,+\r\n/);
    expect(sheet).toContain("88.5");
  });
  it("leaves body numbers out where the app hides them", () => {
    const sheet = dailySheet(records({}, ["eatingDisorder"]));
    expect(sheet).not.toMatch(/Calories|Weight|Waist|88\.5/);
    expect(sheet).toContain("Protein");
  });
  it("copies everything, with readable times", () => {
    expect(plain({ a: [{ toDate: () => new Date(0) }], b: null, c: 1 })).toEqual({ a: ["1970-01-01T00:00:00.000Z"], b: null, c: 1 });
    const copy = JSON.parse(fullCopy(records(), "2027-01-03"));
    expect([copy.savedOn, copy.weights.length, Object.keys(copy.days).length]).toEqual(["2027-01-03", 1, 2]);
  });
  it("says how big a file is", () => {
    expect([12, 1499, 2_340_000].map(sizeText)).toEqual(["under 1 KB", "1 KB", "2.3 MB"]);
  });
});
