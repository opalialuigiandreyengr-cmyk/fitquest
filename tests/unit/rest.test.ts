import { describe, expect, it } from "vitest";
import { withChanges, type Change } from "@/lib/changes";
import { cardLine, claimsChanged, coachMessages, plainText, readCards } from "@/lib/coach";
import { startingProgress } from "@/lib/game";
import type { Hero } from "@/lib/hero";
import type { Profile } from "@/lib/profile";
import { questsFor, setQuest, setRest, type QuestDay } from "@/lib/quests";
import { finishWorkout, planFor } from "@/lib/workout";

const FRIDAY = "2027-01-01", SATURDAY = "2027-01-02";
const profile = { path: "vanguard", experience: "new", equipment: [], sessionMinutes: 30, injuries: "", healthFlags: [], weightKg: 70, goalWeightKg: 65, trainingDays: ["fri"], activity: "light", diet: "none", sleepTime: "23:00", wakeTime: "06:30" } as unknown as Profile;
const hero = { profile, targets: { kcal: 1900, proteinG: 110, waterMl: 2500, steps: 7000 }, progress: startingProgress(profile), startedOn: FRIDAY } as unknown as Hero;
const fresh = (day = FRIDAY): QuestDay => ({ quests: questsFor(hero, day), done: [] });
const rested = () => setRest(hero, FRIDAY, fresh(), true)!;
const ids = (d: QuestDay) => d.quests.map((q) => q.id);

describe("resting on a training day", () => {
  it("swaps only the training quest, for the same one a rest day has", () => {
    expect(rested().quests).toEqual([questsFor(hero, SATURDAY)[0], ...fresh().quests.slice(1)]);
  });
  it("brings back exactly the same day", () => {
    expect(setRest(hero, FRIDAY, rested(), false)).toEqual(fresh());
  });
  it("changes nothing twice, on a rest day, or once training or stretching is done", () => {
    expect(setRest(hero, FRIDAY, rested(), true)).toBeNull();
    expect(setRest(hero, FRIDAY, fresh(), false)).toBeNull();
    expect([setRest(hero, SATURDAY, fresh(SATURDAY), true), setRest(hero, SATURDAY, fresh(SATURDAY), false)]).toEqual([null, null]);
    expect(setRest(hero, FRIDAY, { ...fresh(), done: ["train"] }, true)).toBeNull();
    expect(setRest(hero, FRIDAY, { ...rested(), done: ["recover"] }, false)).toBeNull();
    expect(setRest(hero, FRIDAY, { ...fresh(), workout: { minutes: 5, moves: [] } }, true)).toBeNull();
  });
  it("keeps what was already done and logged", () => {
    const day = { ...fresh(), done: ["steps"], drinks: [{ id: "a", ml: 500 }] };
    expect(setRest(hero, FRIDAY, day, true)).toMatchObject({ done: ["steps"], drinks: day.drinks });
  });
  it("pays the smaller reward, once, and undoing it is exact", () => {
    const on = setQuest(hero.progress, rested(), "recover", true)!;
    expect(on.progress.xp).toBe(20);
    expect(setQuest(on.progress, on.day, "recover", false)!.progress).toEqual({ ...hero.progress, training: { agi: 0 } });
  });
  it("opens the stretching gate, which clears the stretching quest", () => {
    const plan = planFor(profile, FRIDAY, {}, true);
    expect([plan.kind, plan.monster]).toEqual(["recover", "wisp"]);
    expect(planFor(profile, FRIDAY).kind).toBe("train");
    expect(finishWorkout(hero.progress, rested(), { minutes: 6, moves: [] })!.day.done).toEqual(["recover"]);
  });
  it("shows before it is sent, and not twice after", () => {
    const rest = (on: boolean): Change => ({ day: FRIDAY, kind: "rest", data: { rest: on } });
    const day = withChanges(hero, FRIDAY, null, [rest(true)])!;
    expect(ids(day)[0]).toBe("recover");
    expect(withChanges(hero, FRIDAY, day, [rest(true)])).toBe(day);
    expect(withChanges(hero, FRIDAY, null, [rest(true), rest(false)])).toBeNull();
  });
});

describe("the coach's offer to rest", () => {
  const read = (t: string) => readCards(t, FRIDAY, () => "id");
  it("becomes one card, and its line is never shown", () => {
    expect(read("Rest up.\n[REST TODAY]\n**[rest today]**")).toEqual([{ kind: "rest", day: FRIDAY }]);
    expect(plainText("Rest up.\n[REST TODAY]")).toBe("Rest up.");
    for (const part of ["[R", "[RES", "[REST TO"]) expect(plainText(`Rest up. ${part}`)).toBe("Rest up.");
    expect(cardLine({ kind: "rest", day: FRIDAY })).toBe("[REST TODAY]");
  });
  it("ignores anything else", () => {
    for (const t of ["[REST TOMORROW]", "[REST]", "REST TODAY", "[REST 3 DAYS]"]) expect(read(t)).toEqual([]);
  });
  it("is never done by the coach itself", () => {
    expect(claimsChanged("I've changed today's training to stretching.")).toBe(true);
    expect(claimsChanged("You can rest today if you like.")).toBe(false);
  });
  it("the coach sees the gate that is really there", () => {
    const told = (d: QuestDay) => coachMessages({ share: "week", logged: [], messages: [{ role: "user", content: "hi" }] }, hero, d, { today: FRIDAY, days: { [FRIDAY]: d } })[0].content as string;
    expect(told(rested())).toMatch(/not done yet: rest day stretching/);
    expect(told(fresh())).toMatch(/not done yet: training/);
  });
});
