import { z } from "zod";
import { urgentNote, type LogCard } from "./coach";
import { planChangeSchema } from "./plan-change";
import { MEAL_TEXT } from "./estimate";

/** `note` is a safety note from FitQuest itself. `kept` messages are never sent to the AI or saved to the account. */
export type ChatMessage = { id: string; role: "user" | "assistant"; text: string; note?: string; kept?: boolean; cards?: LogCard[] };

/** One line of the chat list. `at` is when it was last saved, in milliseconds. */
export type ChatInfo = { id: string; title: string; count: number; bytes: number; at: number };
export type ChatList = { chats: ChatInfo[]; used: number };

/** Each person's space for saved chats, and where one chat has to stop. */
export const CHAT_SPACE = { total: 1_000_000, chat: 400_000, chats: 100, messages: 100 };

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const state = z.enum(["logged", "skipped"]).optional();
const cardSchema = z.union([
  z.object({ kind: z.literal("water"), day, state, drinks: z.array(z.object({ id: z.uuid(), ml: z.int().positive().max(3000) })).min(1).max(2) }),
  z.object({ kind: z.literal("meal"), day, state, text: z.string().max(MEAL_TEXT.max) }),
  z.object({ kind: z.literal("plan"), day, state, from: planChangeSchema.optional() }).and(planChangeSchema),
  z.object({ kind: z.literal("rest"), day, state }),
]);
export const savedChatSchema = z.object({
  messages: z
    .array(
      z.object({
        id: z.uuid(),
        role: z.enum(["user", "assistant"]),
        text: z.string().max(20_000),
        note: z.string().max(600).optional(),
        cards: z.array(cardSchema).max(4).optional(),
      }),
    )
    .min(1)
    .max(CHAT_SPACE.messages + 2),
});

/** What may leave the phone. Messages about self-harm stay out of the account as well as out of the AI. */
export const savable = (messages: ChatMessage[]): ChatMessage[] =>
  messages.filter((m) => !m.kept && !(m.role === "user" && urgentNote(m.text)?.stop));

/** Joins two copies of one chat, such as from two devices, without losing anything. The newer copy wins. */
export function mergeMessages(old: ChatMessage[], newer: ChatMessage[]): ChatMessage[] {
  const byId = new Map(newer.map((m) => [m.id, m]));
  const known = new Set(old.map((m) => m.id));
  return [
    ...old.map((m) => {
      const next = byId.get(m.id);
      // A used card stays used.
      return next ? { ...next, ...(next.cards && { cards: next.cards.map((c) => (c.state ? c : { ...c, ...statePart(m, c) })) }) } : m;
    }),
    ...newer.filter((m) => !known.has(m.id)),
  ];
}
const statePart = (m: ChatMessage, card: LogCard) => {
  const used = m.cards?.find((c) => c.kind === card.kind);
  return used?.state ? { state: used.state, ...(used.kind === "plan" && used.from && { from: used.from }) } : {};
};

export function titleOf(messages: ChatMessage[]): string {
  const first = (messages.find((m) => m.role === "user") ?? messages[0]).text.replace(/\s+/g, " ").trim();
  return first.length > 60 ? `${first.slice(0, 59).trimEnd()}…` : first || "Chat";
}

/** True when a chat has to end and a new one start. */
export const isFull = (messages: ChatMessage[]) =>
  messages.length >= CHAT_SPACE.messages || messages.reduce((sum, m) => sum + m.text.length, 0) > 250_000;

/** Like "340 KB". Never shows 0 for something that takes space. */
export const sizeText = (bytes: number) =>
  bytes >= 999_500 ? `${Math.round(bytes / 100_000) / 10} MB` : `${bytes ? Math.max(1, Math.round(bytes / 1000)) : 0} KB`;
