import { describe, expect, it } from "vitest";
import type { Progress } from "@/lib/game";
import type { QuestDay } from "@/lib/quests";
import { isLikely, setSleep, sleepMinutes, sleepNote, sleepText } from "@/lib/sleep";

const progress = { level: 2, xp: 10, gold: 20, stats: { str: 5, end: 5, agi: 5, vit: 5, wis: 5 } } as Progress;
const day = { quests: [{ id: "sleep", title: "", hint: "", stat: "wis", xp: 20, gold: 5 }, { id: "water", title: "", hint: "", stat: "vit", xp: 15, gold: 5 }], done: [] } as QuestDay;
const good = { bed: "23:00", wake: "06:30" }, short = { bed: "01:00", wake: "06:00" };

describe("sleep log", () => {
  it("counts past midnight", () => {
    expect([["23:00", "06:30"], ["00:30", "07:00"], ["22:15", "22:15"], ["13:00", "19:00"]].map(([b, w]) => sleepMinutes(b, w))).toEqual([450, 390, 0, 360]);
  });
  it("catches AM and PM mix-ups", () => {
    expect([sleepMinutes("11:00", "06:00"), 0, 29, 30, 960, 961].map(isLikely)).toEqual([false, false, false, true, true, false]);
  });
  it("clears the quest at 7 hours, and takes it back exactly", () => {
    const a = setSleep(progress, day, good)!;
    expect([a.day.done, a.day.sleep, a.progress.xp]).toEqual([["sleep"], { ...good, minutes: 450 }, 30]);
    const b = setSleep(a.progress, a.day, short)!;
    expect([b.day.done, b.progress.xp, b.progress.gold]).toEqual([[], 10, 20]);
    const c = setSleep(a.progress, a.day, null)!;
    expect(c.day).toStrictEqual(day);
    expect(c.progress).toMatchObject({ xp: 10, gold: 20 });
  });
  it("exactly 7 hours is enough", () => {
    expect(setSleep(progress, day, { bed: "23:00", wake: "06:00" })!.day.done).toEqual(["sleep"]);
    expect(setSleep(progress, day, { bed: "23:01", wake: "06:00" })!.day.done).toEqual([]);
  });
  it("does nothing when repeated", () => {
    const a = setSleep(progress, day, good)!;
    expect(setSleep(a.progress, a.day, good)).toBeNull();
    expect(setSleep(progress, day, null)).toBeNull();
  });
  it("never pays twice for a quest ticked by hand", () => {
    expect(setSleep(progress, { ...day, done: ["sleep"] }, good)!.progress.xp).toBe(10);
  });
  it("speaks plainly", () => {
    expect([450, 420, 45, 0].map(sleepText)).toEqual(["7 h 30 min", "7 h", "45 min", "0 min"]);
    expect(sleepNote(240)).toContain("Go easy");
    expect(sleepNote(390)).toContain("30 min short");
    expect(sleepNote(450)).toContain("cleared");
  });
});
