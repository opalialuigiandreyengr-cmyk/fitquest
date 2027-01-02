import { describe, expect, it } from "vitest";
import { hasEntries, levelOf, monthGrid, monthOf } from "@/lib/calendar";
import type { QuestDay } from "@/lib/quests";

const day = (done: number, more: Partial<QuestDay> = {}) => ({ quests: Array(5).fill({}), done: Array(done).fill("x"), ...more }) as QuestDay;

describe("calendar", () => {
  it("steps back over a new year, even from the 31st", () => {
    expect([monthOf("2027-01-02"), monthOf("2027-01-02", 1), monthOf("2027-03-31", 1), monthOf("2027-01-31", 13)]).toEqual(["2027-01", "2026-12", "2027-02", "2025-12"]);
  });
  it("lays months out from Monday", () => {
    // January 2027 starts on a Friday, February 2027 on a Monday, August 2027 on a Sunday.
    expect(["2027-01", "2027-02", "2027-08", "2028-02"].map((m) => [monthGrid(m).blanks, monthGrid(m).days.length])).toEqual([[4, 31], [0, 28], [6, 31], [1, 29]]);
    expect(monthGrid("2027-02").days.at(-1)).toBe("2027-02-28");
  });
  it("grades a day by its quests", () => {
    expect([undefined, day(0), day(0, { minimum: true }), day(2), day(3), day(4), day(5)].map(levelOf)).toEqual([0, 0, 1, 1, 2, 2, 3]);
  });
  it("knows an emptied day from a used one", () => {
    expect([undefined, day(0), day(0, { meals: [], drinks: [] })].some(hasEntries)).toBe(false);
    expect([day(1), day(0, { minimum: true }), day(0, { drinks: [{ id: "a", ml: 250 }] })].every(hasEntries)).toBe(true);
  });
});
