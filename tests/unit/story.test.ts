import { describe, expect, it } from "vitest";
import { noTally } from "@/lib/badges";
import { startingProgress } from "@/lib/game";
import type { Profile } from "@/lib/profile";
import { aimOf, CAST, CHAPTER_REWARD, CHAPTERS, fill, finishChapter, PLACES, storyNow } from "@/lib/story";

const progress = startingProgress({ path: "vanguard", experience: "new", sleepTime: "23:00", wakeTime: "06:30" } as Profile);
const hero = (quests: number, read = 0) => ({ progress, tally: { ...noTally(), quests }, ...(read && { story: { read } }) });
const person = (p: Partial<Profile>) => ({ goal: "lose", weightKg: 64, goalWeightKg: 58, healthFlags: [], ...p }) as unknown as Profile;

describe("the main story", () => {
  it("opens the first chapter at once and the others later, in order", () => {
    expect(CHAPTERS[0].at).toBe(0);
    expect(CHAPTERS.every((c, i) => !i || c.at > CHAPTERS[i - 1].at)).toBe(true);
    expect(CHAPTERS.every((c) => PLACES.includes(c.place) && c.lines.every(([w]) => w === "" || w in CAST))).toBe(true);
  });
  it("knows how far the next chapter is", () => {
    expect(storyNow(hero(0))).toMatchObject({ read: 0, ready: true, left: 0 });
    expect(storyNow(hero(4, 1))).toMatchObject({ ready: false, left: 6, part: 0.4 });
    expect(storyNow(hero(999, CHAPTERS.length))).toMatchObject({ next: undefined, ready: false, left: 0 });
    expect(storyNow({})).toMatchObject({ lit: 0, ready: true });
  });
  it("pays once, in order, and only for an open chapter", () => {
    const done = finishChapter(hero(0), 1) as Exclude<ReturnType<typeof finishChapter>, string | null>;
    expect(done.story).toEqual({ read: 1 });
    expect(done.progress.xp).toBe(progress.xp + CHAPTER_REWARD.xp);
    expect(done.progress.gold).toBe(progress.gold + CHAPTER_REWARD.gold);
    expect(finishChapter(hero(0, 1), 1)).toBeNull();
    expect(typeof finishChapter(hero(9, 1), 2)).toBe("string");
    expect(typeof finishChapter(hero(500, 1), 4)).toBe("string");
  });
  it("stays read when quests are undone", () => expect(storyNow(hero(3, 2)).read).toBe(2));
  it("never talks about weight, and is careful with who it speaks to", () => {
    const all = CHAPTERS.flatMap((c) => c.lines.map(([, t]) => t)).join(" ");
    expect(all).not.toMatch(/\bkg\b|kilo|weight|calorie|\bfat\b|thin\b|diet/i);
    expect(aimOf(person({ healthFlags: ["eatingDisorder"] as Profile["healthFlags"] }))).toBe("take good care of myself");
    expect(fill("{name}, to {goal}", "Ryu", "take good care of myself", "tala")).toBe("Ryu, to take good care of yourself");
    expect(fill("GO, {name}", "Ryu", "", "golem")).toBe("GO, RYU");
  });
  it("leaves nothing unfilled", () => {
    for (const c of CHAPTERS) for (const [w, t] of c.lines) expect(fill(t, "Ryu", "grow stronger", w)).not.toMatch(/[{}]/);
  });
});
