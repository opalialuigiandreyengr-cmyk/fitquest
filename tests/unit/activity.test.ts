import { describe, expect, it } from "vitest";
import { activitySchema, addActivity, clock, pastActs, recordsOf, removeActivity, speedText, stepsOf, summaryOf, tooFast, type Activity } from "@/lib/activity";
import type { Progress } from "@/lib/game";
import type { QuestDay } from "@/lib/quests";
import { addFix, bestOver, endOf, finishTrack, lately, metersBetween, metersOf, newTrack, openRoute, packRoute, pauseTrack, resumeTrack, secsOf, simpler, splitsOf, type Spot, type Track } from "@/lib/track";

const progress = { level: 2, xp: 10, gold: 20, stats: { str: 5, end: 5, agi: 5, vit: 5, wis: 5 } } as Progress;
const day = { quests: [{ id: "steps", title: "", hint: "", stat: "end", xp: 25, gold: 5 }, { id: "water", title: "", hint: "", stat: "vit", xp: 15, gold: 5 }], done: [] } as QuestDay;
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const act = (n: number, a: Partial<Activity> = {}): Activity => ({ id: uuid(n), type: "basketball", minutes: 30, ...a });
const GOAL = 7000;

describe("exercise outside the quests", () => {
  it("pays once a day, whatever the amount, and takes it back exactly", () => {
    const a = addActivity(progress, day, act(1), GOAL)!;
    expect([a.progress.xp, a.progress.gold, a.day.active]).toEqual([30, 25, 30]);
    const b = addActivity(a.progress, a.day, act(2, { minutes: 90 }), GOAL)!;
    expect([b.progress.xp, b.day.active]).toEqual([30, 120]);
    const c = removeActivity(b.progress, b.day, uuid(1), GOAL)!;
    expect(c.progress.xp).toBe(30);
    const d = removeActivity(c.progress, c.day, uuid(2), GOAL)!;
    expect(d.day).toStrictEqual(day);
    expect(d.progress).toMatchObject({ xp: 10, gold: 20 });
  });
  it("gives nothing under 10 minutes, nor for sending it twice", () => {
    const a = addActivity(progress, day, act(1, { minutes: 9 }), GOAL)!;
    expect(a.progress.xp).toBe(10);
    expect(addActivity(a.progress, a.day, act(1), GOAL)).toBeNull();
    expect(removeActivity(progress, day, uuid(1), GOAL)).toBeNull();
  });
  it("clears the steps quest when the day's walks are long enough, and not for a bike ride", () => {
    const a = addActivity(progress, day, act(1, { type: "walk", minutes: 40, km: 3 }), GOAL)!;
    expect(a.day.done).toEqual([]);
    const b = addActivity(a.progress, a.day, act(2, { type: "run", minutes: 25, km: 4 }), GOAL)!;
    expect([b.day.done, stepsOf(b.day.acts)]).toEqual([["steps"], 8050]);
    expect(removeActivity(b.progress, b.day, uuid(2), GOAL)!.day.done).toEqual([]);
    expect(addActivity(progress, day, act(3, { type: "bike", minutes: 120, km: 40 }), GOAL)!.day.done).toEqual([]);
  });
  it("refuses what can't be true", () => {
    const good = (a: Partial<Activity>) => activitySchema.safeParse(act(1, a)).success;
    expect(good({ type: "run", minutes: 30, km: 5 })).toBe(true);
    expect([good({ type: "run", minutes: 5, km: 10 }), good({ km: 5 }), good({ minutes: 0 }), good({ minutes: 900 }), good({ sets: [{ name: "Squat", sets: 3, reps: 10 }] }), good({ type: "swim", minutes: 30, km: 1, gps: { start: 1, secs: 1800, splits: [] } })]).toEqual([false, false, false, false, false, false]);
    expect(good({ type: "strength", sets: [{ name: "Squat", sets: 3, reps: 10, kg: 40 }] })).toBe(true);
    expect(tooFast({ type: "bike", minutes: 60, km: 30 })).toBe(false);
  });
  it("writes times and speeds the way runners do", () => {
    expect([clock(332), clock(3932), speedText("run", 5000, 1650), speedText("bike", 20000, 3600), speedText("run", 5, 60)]).toEqual(["5:32", "1:05:32", "5:30 /km", "20.0 km/h", "–"]);
    expect(summaryOf(act(1, { type: "run", minutes: 30, km: 5 }))).toBe("5 km, 30 min, 6:00 /km");
    expect(summaryOf(act(1))).toBe("30 min");
  });
  it("keeps the best ones, earliest first on a tie, without speed for anyone told to go easy", () => {
    const run = (n: number, km: number, best1?: number) => act(n, { type: "run", minutes: 40, km, gps: { start: 1, secs: 2400, splits: [], ...(best1 && { best1 }) } });
    const past = pastActs({ "2026-01-02": { ...day, acts: [run(1, 5, 330)] }, "2026-01-05": { ...day, acts: [run(2, 5, 320), act(9)] } });
    expect(past.map((p) => p.act.id)).toEqual([uuid(9), uuid(2), uuid(1)]);
    const [r] = recordsOf(past, false);
    expect([r.count, r.km, r.best.map((b) => [b.label, b.value, b.day])]).toEqual([2, 10, [["Farthest", "5 km", "2026-01-02"], ["Fastest km", "5:20", "2026-01-05"]]]);
    expect(recordsOf(past, true)[0].best.map((b) => b.label)).toEqual(["Farthest"]);
  });
});

/** North by this many metres from a spot in Manila. */
const north = (m: number) => 14.58 + m / 111_194.9;
const walk = (type: "walk" | "run", steps: [secs: number, m: number][], accuracy = 8): Track =>
  steps.reduce((t, [s, m]) => addFix(t, { lat: north(m), lng: 120.98, accuracy, at: s * 1000 }), newTrack(uuid(1), type, 0));

describe("recording with GPS", () => {
  it("measures a straight road", () => {
    expect(metersBetween([14.58, 120.98], [north(1000), 120.98])).toBeCloseTo(1000, 0);
    const t = walk("run", Array.from({ length: 201 }, (_, i) => [i * 5, i * 15]));
    expect(metersOf(t)).toBeCloseTo(3000, -1);
    expect(splitsOf(t.spots).every((s) => Math.abs(s - 333) <= 1)).toBe(true);
    expect(bestOver(t.spots, 1000)).toBeGreaterThan(331);
    expect(bestOver(t.spots, 5000)).toBeUndefined();
  });
  it("doesn't count wandering while standing still, or weak GPS", () => {
    expect(metersOf(walk("walk", [[0, 0], [5, 3], [10, -3], [15, 2], [20, 0]]))).toBe(0);
    expect(walk("walk", [[0, 0], [60, 80]], 90).spots).toHaveLength(0);
  });
  it("drops one wild jump, but moves on when the first place was the wrong one", () => {
    expect(metersOf(walk("walk", [[0, 0], [5, 7], [10, 900], [15, 21], [20, 28]]))).toBeCloseTo(28, 0);
    const t = walk("walk", [[0, 5000], [2, 0], [4, 0], [6, 0], [8, 0], [10, 0], [20, 14]]);
    expect(metersOf(t)).toBeCloseTo(14, 0);
  });
  it("leaves out pauses, in time and in distance", () => {
    let t = walk("walk", [[0, 0], [60, 80]]);
    t = resumeTrack(pauseTrack(t, 60_000), 660_000);
    expect(secsOf(t, 670_000)).toBe(70);
    t = addFix(t, { lat: north(900), lng: 120.98, accuracy: 8, at: 661_000 });
    t = addFix(t, { lat: north(980), lng: 120.98, accuracy: 8, at: 721_000 });
    expect(metersOf(t)).toBeCloseTo(160, 0);
    expect(addFix(pauseTrack(t, 800_000), { lat: north(2000), lng: 120.98, accuracy: 8, at: 900_000 })).toEqual(pauseTrack(t, 800_000));
  });
  it("joins a gap with a straight line and says so", () => {
    const t = walk("walk", [[0, 0], [10, 14], [610, 814]]);
    expect([Math.round(metersOf(t)), t.blind]).toEqual([814, 600]);
  });
  it("ends a forgotten one where the moving stopped", () => {
    const t = walk("walk", [[0, 0], [300, 400], [600, 800]]);
    expect([endOf(t, 900_000), endOf(t, 7_200_000)]).toEqual([{ secs: 900, idle: false }, { secs: 600, idle: true }]);
    expect(finishTrack(t, 7_200_000)!.minutes).toBe(10);
  });
  it("finds the fastest stretch anywhere", () => {
    const spots: Spot[] = [[0, 0, 0, 0], [0, 0, 400, 1000], [0, 0, 500, 1500], [0, 0, 600, 2000], [0, 0, 1000, 3000]];
    expect(bestOver(spots, 1000)).toBe(200);
  });
  it("knows the pace of the last moments", () => {
    const t = walk("run", [[0, 0], [30, 60], [60, 120], [90, 240], [120, 360]]);
    const { m, secs } = lately(t, 120_000);
    expect([Math.round(m), secs]).toEqual([240, 60]);
  });
  it("packs a route small and opens it again", () => {
    // The example in Google's own description of the format.
    expect(packRoute([[38.5, -120.2], [40.7, -120.95], [43.252, -126.453]])).toBe("_p~iF~ps|U_ulLnnqC_mqNvxq`@");
    expect(openRoute("_p~iF~ps|U_ulLnnqC_mqNvxq`@")).toEqual([[38.5, -120.2], [40.7, -120.95], [43.252, -126.453]]);
    expect(simpler(walk("walk", Array.from({ length: 50 }, (_, i) => [i * 10, i * 14])).spots, 3)).toHaveLength(2);
  });
  it("finishes as something that can be saved, however long and crooked", () => {
    let t = newTrack(uuid(1), "walk", 1_700_000_000_000);
    for (let i = 0; i < 6000; i++) t = addFix(t, { lat: 14.58 + i * 0.00009 + Math.sin(i) * 0.00006, lng: 120.98 + Math.cos(i * 1.7) * 0.00006, accuracy: 8, at: 1_700_000_000_000 + i * 7000 });
    const done = finishTrack(t, 1_700_000_000_000 + 6000 * 7000)!;
    expect(activitySchema.safeParse(done).error).toBeUndefined();
    expect(done.gps!.route!.length).toBeLessThanOrEqual(12_000);
    expect(finishTrack(t, 1_700_000_000_000 + 6000 * 7000, false)!.gps!.route).toBeUndefined();
    expect(finishTrack(newTrack(uuid(1), "run", 0), 90_000)).toBeNull();
  });
});
