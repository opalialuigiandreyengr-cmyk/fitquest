import { describe, expect, it } from "vitest";
import { savedChatSchema, mergeMessages, type ChatMessage } from "@/lib/chats";
import { cardLine, claimsChanged, plainText, readCards } from "@/lib/coach";
import { checkPlan, planChangeSchema, readDays, readMinutes } from "@/lib/plan-change";
import type { Profile } from "@/lib/profile";

const read = (t: string) => readCards(t, "2027-01-02", () => "id");
const who = (healthFlags: string[] = []) => ({ trainingDays: ["fri", "mon", "wed"], sessionMinutes: 30, healthFlags }) as unknown as Profile;

describe("plan changes the coach offers", () => {
  it("reads days and minutes into one card, and hides the lines", () => {
    const t = "Shorter is fine.\n[PLAN DAYS Monday, Wed & sat]\n**[PLAN MINUTES 20 min]**";
    expect(read(t)).toEqual([{ kind: "plan", day: "2027-01-02", days: ["mon", "wed", "sat"], minutes: 20 }]);
    expect(plainText(t)).toBe("Shorter is fine.");
    expect(cardLine(read(t)[0])).toBe("[PLAN DAYS mon wed sat]\n[PLAN MINUTES 20]");
    expect(read("[LOG WATER 250] [PLAN MINUTES 15]").map((c) => c.kind)).toEqual(["water", "plan"]);
  });
  it("never shows a line that is still arriving", () => {
    for (const line of ["[PLAN DAYS mon wed]", "[PLAN MINUTES 20]"]) for (let i = 1; i <= line.length; i++) expect(plainText(`Okay.\n${line.slice(0, i)}`), line.slice(0, i)).toBe("Okay.");
  });
  it("understands other words for days, and refuses guesses, every day, and odd lengths", () => {
    expect([readDays("lunes, miyerkules at biyernes"), readDays("Tues Thurs Sunday"), readDays("fri mon mon")]).toEqual([["mon", "wed", "fri"], ["tue", "thu", "sun"], ["mon", "fri"]]);
    for (const t of ["", "weekdays", "mon or someday", "mon tue wed thu fri sat sun"]) expect(readDays(t), t).toBeNull();
    expect([readMinutes("22"), readMinutes("45 minutes")]).toEqual([20, 45]);
    for (const t of ["5", "90", "-20", "2 hours", "20-30", ""]) expect(readMinutes(t), t).toBeNull();
    expect(read("[PLAN MINUTES 300] [PLAN DAYS whenever] [PLAN XP 900]")).toEqual([]);
  });
  it("offers only what is different", () => {
    expect(checkPlan({ days: ["mon", "wed", "fri"], minutes: 20 }, who())).toEqual({ change: { minutes: 20 } });
    expect(checkPlan({ days: ["mon", "wed", "fri"] }, who())).toEqual({ no: "same" });
    expect(checkPlan({ days: ["mon", "tue", "wed", "fri"], minutes: 45 }, who())).toHaveProperty("change");
  });
  it("never offers more training with a health condition, but less or other days is fine", () => {
    for (const c of [{ minutes: 45 }, { days: ["mon", "tue", "wed", "fri"] }, { days: ["mon"], minutes: 60 }, { days: ["mon", "tue", "wed", "fri"], minutes: 10 }] as const) expect(checkPlan(c as never, who(["heart"]))).toEqual({ no: "doctor" });
    for (const c of [{ minutes: 15 }, { days: ["tue", "thu"] }, { days: ["tue", "thu", "sat"] }] as const) expect(checkPlan(c as never, who(["heart"]))).toHaveProperty("change");
  });
  it("saves only plans the profile allows", () => {
    const ok = (v: unknown) => planChangeSchema.safeParse(v).success;
    expect([ok({ minutes: 20 }), ok({ days: ["fri", "mon"] })]).toEqual([true, true]);
    for (const v of [{}, { minutes: 5 }, { minutes: 500 }, { days: [] }, { days: ["someday"] }, { minutes: 20.5 }, null]) expect(ok(v)).toBe(false);
  });
  it("keeps its card in saved chats, with the way back", () => {
    const id = "11111111-1111-4111-8111-111111111111";
    const m = (more: object) => [{ id, role: "assistant", text: "a", cards: [{ kind: "plan", day: "2027-01-02", minutes: 20, ...more }] }] as unknown as ChatMessage[];
    const used = m({ state: "logged", from: { minutes: 30 } });
    expect(savedChatSchema.parse({ messages: used }).messages).toEqual(used);
    expect(mergeMessages(used, m({}))[0].cards![0]).toMatchObject({ state: "logged", from: { minutes: 30 } });
    expect(savedChatSchema.safeParse({ messages: m({ minutes: 9999 }) }).success).toBe(false);
  });
  it("notices false claims that the plan was changed", () => {
    for (const t of ["I've changed your training days to Monday.", "Your plan has been updated.", "I set your workouts to 20 minutes."]) expect(claimsChanged(t), t).toBe(true);
    for (const t of ["Tap the card to change your plan.", "You could set your workouts to 20 minutes.", "The app adjusts your plan by itself."]) expect(claimsChanged(t), t).toBe(false);
  });
});
