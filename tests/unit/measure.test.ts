import { describe, expect, it } from "vitest";
import { changeOf, MAX_MEASURED, parseCm, saveMeasured, seriesOf, sizesSchema, waistAim } from "@/lib/measure";

describe("body measurements", () => {
  it("replaces the same day, keeps days in order and never stores gaps", () => {
    const a = saveMeasured([{ day: "2027-01-10", waist: 88 }], "2027-01-03", { waist: 90, arm: undefined });
    expect(a).toStrictEqual([{ day: "2027-01-03", waist: 90 }, { day: "2027-01-10", waist: 88 }]);
    expect(saveMeasured(a, "2027-01-10", { chest: 95 })[1]).toStrictEqual({ day: "2027-01-10", chest: 95 });
    expect(saveMeasured(a, "2027-01-10", {})).toHaveLength(1);
    expect(saveMeasured(undefined, "2027-01-10", {})).toEqual([]);
  });
  it("keeps the newest when full", () => {
    const many = Array.from({ length: MAX_MEASURED }, (_, i) => ({ day: new Date(Date.UTC(2022, 0, i + 1)).toISOString().slice(0, 10), waist: 90 }));
    const next = saveMeasured(many, "2027-01-10", { waist: 80 });
    expect([next.length, next.at(-1)!.waist, next[0].day]).toEqual([MAX_MEASURED, 80, "2022-01-02"]);
  });
  it("reads typed sizes", () => {
    expect(["88", "88,45", " ", "abc", "12", "300"].map((t) => parseCm("waist", t))).toEqual([88, 88.5, undefined, null, null, null]);
    expect(parseCm("arm", "31.2")).toBe(31.2);
  });
  it("checks sizes on the server", () => {
    expect([{ waist: 88 }, {}, { waist: -1 }, { arm: 200 }, { waist: "88" }].map((s) => sizesSchema.safeParse(s).success)).toEqual([true, true, false, false, false]);
  });
  it("follows one part, skipping days without it", () => {
    const s = seriesOf([{ day: "a", waist: 90 }, { day: "b", chest: 100 }, { day: "c", waist: 87.4 }], "waist");
    expect([s.length, changeOf(s), changeOf(s.slice(1))]).toEqual([2, -2.6, null]);
  });
  it("aims under half the height", () => {
    expect([170, 171, 165.5].map(waistAim)).toEqual([84, 85, 82]);
  });
});
