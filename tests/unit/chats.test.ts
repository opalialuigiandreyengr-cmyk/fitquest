import { expect, it } from "vitest";
import { isFull, mergeMessages, savable, savedChatSchema, sizeText, titleOf, type ChatMessage } from "@/lib/chats";

const m = (id: string, text: string, more: Partial<ChatMessage> = {}): ChatMessage => ({ id, role: "user", text, ...more });
const water = (state?: "logged") => ({ kind: "water" as const, day: "2027-01-02", drinks: [{ id: "d", ml: 250 }], ...(state && { state }) });

it("joins two copies without losing messages or repeating them", () => {
  const joined = mergeMessages([m("1", "a"), m("2", "half"), m("x", "laptop")], [m("1", "a"), m("2", "whole"), m("3", "phone")]);
  expect(joined.map((x) => x.text)).toEqual(["a", "whole", "laptop", "phone"]);
});
it("a used card stays used when an older copy arrives", () => {
  const [one] = mergeMessages([m("1", "a", { cards: [water("logged")] })], [m("1", "a", { cards: [water()] })]);
  expect(one.cards![0].state).toBe("logged");
});
it("keeps self-harm messages off the account", () => {
  expect(savable([m("1", "hi"), m("2", "stop", { kept: true }), m("3", "i want to die")]).map((x) => x.id)).toEqual(["1"]);
});
it("makes short titles", () => {
  expect(titleOf([m("1", "  two\n lines ")])).toBe("two lines");
  expect(titleOf([m("1", "x".repeat(200))])).toHaveLength(60);
});
it("ends chats that are too long, and words sizes", () => {
  expect([isFull([m("1", "a")]), isFull(Array(100).fill(m("1", "a"))), isFull([m("1", "a".repeat(250_001))])]).toEqual([false, true, true]);
  expect([0, 10, 340_200, 1_000_000].map(sizeText)).toEqual(["0 KB", "1 KB", "340 KB", "1 MB"]);
});
it("refuses chats in the wrong shape", () => {
  const id = "11111111-1111-4111-8111-111111111111";
  expect(savedChatSchema.safeParse({ messages: [m(id, "hi")] }).success).toBe(true);
  expect(savedChatSchema.safeParse({ messages: [{ ...m(id, "hi"), role: "system" }] }).success).toBe(false);
  expect(savedChatSchema.safeParse({ messages: [] }).success).toBe(false);
});
