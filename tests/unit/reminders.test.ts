import { describe, expect, it } from "vitest";
import type { Hero } from "@/lib/hero";
import type { QuestDay } from "@/lib/quests";
import { canNudgeWater, DEFAULTS, dueNow, goodEndpoint, goodTime } from "@/lib/reminders";

const H = 3_600_000, DAY = "2027-01-10";
const at = (clock: string) => Date.parse(`${DAY}T${clock}:00+08:00`);
const hero = (more: object = {}, flags: string[] = []) => ({ profile: { healthFlags: flags }, targets: { waterMl: 2000 }, reminders: { ...DEFAULTS, on: true, water: true, ...more } }) as unknown as Hero;
const day = (done: number, ml = 0, minimum = false) => ({ quests: [], done: Array(done).fill("x"), minimum, drinks: [{ id: "a", ml }] }) as unknown as QuestDay;
const tags = (h: Hero, d: QuestDay | null, clock: string, sent: string[] = []) => dueNow(h, DAY, d, sent, at(clock)).map((p) => p.tag);

describe("reminders", () => {
  it("nudges about quests in the hour after the chosen time, unless the day counts", () => {
    expect([tags(hero(), day(1), "18:59"), tags(hero(), day(1), "19:00"), tags(hero(), null, "19:59"), tags(hero(), null, "20:00")]).toEqual([[], ["quests"], ["quests"], []]);
    expect([tags(hero(), day(3), "19:00"), tags(hero(), day(0, 0, true), "19:00"), tags(hero({ quests: false }), null, "19:00")]).toEqual([[], [], []]);
    expect(dueNow(hero(), DAY, day(2), [], at("19:00"))[0].body).toMatch(/^1 more quest and/);
    expect(tags(hero({ on: false }), null, "19:00")).toEqual([]);
  });
  it("nudges about water only when behind, and never with a heart or kidney condition", () => {
    expect([tags(hero(), day(0, 900), "14:10"), tags(hero(), day(0, 1000), "14:10"), tags(hero(), null, "12:00")]).toEqual([["water"], [], []]);
    for (const flag of ["heart", "kidney"]) expect(tags(hero({}, [flag]), null, "14:10")).toEqual([]);
    expect(canNudgeWater({ healthFlags: ["diabetes"] })).toBe(true);
  });
  it("says when a fast is done, and waits for the morning", () => {
    const fasting = (start: number) => ({ ...hero(), fasting: { now: { start, hours: 12 } } }) as Hero;
    expect(tags(fasting(at("08:00") - 12 * H + 60_000), null, "08:00")).toEqual([]);
    expect(tags(fasting(at("08:00") - 12 * H), null, "08:00")).toEqual(["fast"]);
    const night = fasting(at("01:00") - 12 * H);
    expect([tags(night, null, "01:30"), tags(night, null, "06:59"), tags(night, null, "07:00")]).toEqual([[], [], ["fast"]]);
    expect(dueNow(night, DAY, null, [], at("07:00"))[0].body).toMatch(/is over/);
    expect(tags(fasting(at("08:00") - 30 * H), null, "08:00")).toEqual([]);
    expect(tags({ ...fasting(at("08:00") - 12 * H), reminders: hero({ fast: false }).reminders } as Hero, null, "08:00")).toEqual([]);
  });
  it("sends each one once, never at night, and keeps numbers about the body off the lock screen", () => {
    const first = dueNow(hero(), DAY, null, [], at("14:00"));
    expect(dueNow(hero(), DAY, null, first.map((p) => p.key), at("14:15"))).toEqual([]);
    for (const clock of ["22:00", "23:30", "00:00", "06:45"]) expect(tags(hero({ questsAt: clock }), null, clock)).toEqual([]);
    expect(first[0].title + first[0].body).not.toMatch(/\d/);
  });
  it("takes only daytime times and real push services", () => {
    expect(["07:00", "21:30", "06:59", "21:31", "9:00", "25:00", ""].map(goodTime)).toEqual([true, true, false, false, false, false, false]);
    expect(["https://web.push.apple.com/abc", "https://fcm.googleapis.com/fcm/send/x", "https://updates.push.services.mozilla.com/wpush/v2/x", "https://a.notify.windows.com/w"].every(goodEndpoint)).toBe(true);
    for (const bad of ["http://web.push.apple.com/a", "https://web.push.apple.com.evil.test/a", "https://evil.test/web.push.apple.com", "https://169.254.169.254/", "https://a@web.push.apple.com/", "https://web.push.apple.com:8443/", "no"]) expect(goodEndpoint(bad)).toBe(false);
  });
});
