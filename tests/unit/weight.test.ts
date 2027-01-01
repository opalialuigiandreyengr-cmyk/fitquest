import { describe, expect, it } from "vitest";
import { losingTooFast, parseKg, trendOf } from "@/lib/weight";

const on = (n: number) => new Date(Date.UTC(2027, 0, 1 + n)).toISOString().slice(0, 10);

describe("weight", () => {
  it("averages only the last seven days", () => {
    const trend = trendOf([{ day: on(0), kg: 90 }, { day: on(6), kg: 88 }, { day: on(7), kg: 86 }]);
    expect(trend.map((t) => t.kg)).toEqual([90, 89, 87]);
  });
  it("reads typed weights", () => {
    expect([" 89,5 ", "89.54", "", "abc", "20", "400"].map(parseKg)).toEqual([89.5, 89.5, null, null, null, null]);
  });
  it("warns only about a sustained fast loss", () => {
    const daily = (perDay: number, days: number) => Array.from({ length: days }, (_, i) => ({ day: on(i), kg: 90 - perDay * i }));
    expect(losingTooFast(daily(0.25, 21))).toBe(true);
    expect(losingTooFast(daily(0.08, 21))).toBe(false);
    expect(losingTooFast(daily(0.5, 5))).toBe(false);
    expect(losingTooFast([])).toBe(false);
  });
});
