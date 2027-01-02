import { describe, expect, it } from "vitest";
import { clockText, clockValue, endFast, fastingBlock, fastNow, lastTimeAt, removeFast, startFast, type Fasting } from "@/lib/fasting";

const H = 3_600_000, now = Date.parse("2027-01-10T12:00:00Z"); // 8 PM in the Philippines
const well = { healthFlags: [], weightKg: 64, heightCm: 170 } as unknown as Parameters<typeof fastingBlock>[0];

describe("fasting", () => {
  it("is off for every health flag and under a healthy weight", () => {
    for (const flag of ["pregnant", "eatingDisorder", "heart", "diabetes", "kidney"]) expect(fastingBlock({ ...well, healthFlags: [flag] } as typeof well)).toBe("health");
    expect([fastingBlock(well), fastingBlock({ ...well, weightKg: 50 })]).toEqual([null, "weight"]);
  });
  it("starts once, from now or the last meal", () => {
    const a = startFast(undefined, { start: now - 2 * H, hours: 14 }, now) as Fasting;
    expect(a).toEqual({ now: { start: now - 2 * H, hours: 14 } });
    expect(startFast(a, { start: now, hours: 12 }, now)).toBe(a);
    expect(startFast({}, { start: now + H, hours: 12 }, now)).toMatch(/hasn't come/);
    expect(startFast({}, { start: now - 13 * H, hours: 12 }, now)).toMatch(/at most 12 hours/);
  });
  it("leaves 8 hours to eat, so fasts can't be joined", () => {
    const f: Fasting = { past: [{ start: now - 20 * H, end: now - 4 * H, hours: 16 }] };
    expect(startFast(f, { start: now, hours: 12 }, now)).toMatch(/from 12:00\sam/i);
    expect(startFast(f, { start: now + 4 * H, hours: 12 }, now + 4 * H)).toHaveProperty("now");
  });
  it("never counts past 16 hours", () => {
    const f: Fasting = { now: { start: now - 30 * H, hours: 12 } };
    expect((endFast(f, now, now) as Fasting).past![0].end).toBe(now - 14 * H);
    expect(fastNow(f.now!, now)).toMatchObject({ minutes: 960, share: 1, done: true, over: true });
  });
  it("ends early without fuss, and drops slips", () => {
    const f: Fasting = { now: { start: now - 5 * H, hours: 12 }, past: [] };
    expect(endFast(f, now - H, now)).toEqual({ past: [{ start: now - 5 * H, hours: 12, end: now - H }] });
    expect(endFast(f, null, now)).toEqual({ past: [] });
    expect(endFast(f, now - 5 * H + 60_000, now)).toEqual({ past: [] });
    expect(endFast(f, now - 6 * H, now)).toMatch(/after/);
    expect(endFast({}, now, now)).toEqual({});
    expect(removeFast({ past: [{ start: 1, end: 2, hours: 12 }] }, 1)).toEqual({ past: [] });
  });
  it("reads clock times in the Philippines", () => {
    expect([clockValue(now), clockText(now)].join()).toMatch(/^20:00,8:00\spm$/i);
    expect(lastTimeAt("19:30", now)).toBe(now - H / 2);
    expect(lastTimeAt("20:00", now)).toBe(now);
    expect(lastTimeAt("21:00", now)).toBe(now - 23 * H);
    const early = Date.parse("2027-01-09T17:00:00Z"); // 1 AM
    expect(lastTimeAt("23:00", early)).toBe(early - 2 * H);
  });
});
