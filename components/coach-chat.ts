"use client";

import { useSyncExternalStore } from "react";
import { PHONE_KEY, send as request } from "@/lib/client";
import { cardLine, CHAT, claimsLogged, NOTE_MARK, plainText, readCards, urgentNote, type LogCard, type Share } from "@/lib/coach";
import { today } from "@/lib/date";

/** `note` is a safety note from FitQuest itself. `kept` messages are never sent to the AI. */
export type ChatMessage = { id: string; role: "user" | "assistant"; text: string; note?: string; kept?: boolean; cards?: LogCard[] };
type Chat = { uid: string; messages: ChatMessage[]; share: Share; busy: boolean; error: string };

/**
 * The chat lives outside the page, so an answer keeps arriving while another tab is open.
 * It is stored on this phone only, and `leave` in lib/client.ts removes it.
 */
let chat: Chat = { uid: "", messages: [], share: "none", busy: false, error: "" };
let stopper: AbortController | undefined;
const watchers = new Set<() => void>();
const EMPTY = chat;

function update(patch: Partial<Chat>) {
  chat = { ...chat, ...patch };
  watchers.forEach((w) => w());
}

function keep() {
  try {
    localStorage.setItem(`${PHONE_KEY}coach:${chat.uid}`, JSON.stringify({ messages: chat.messages.slice(-60), share: chat.share }));
  } catch {
    // Full or blocked storage only means the chat won't be there next time.
  }
}

function open(uid: string) {
  if (chat.uid === uid) return;
  stopper?.abort();
  let saved: Partial<Chat> = {};
  try {
    saved = JSON.parse(localStorage.getItem(`${PHONE_KEY}coach:${uid}`) ?? "{}");
  } catch {}
  chat = {
    ...EMPTY,
    uid,
    messages: Array.isArray(saved.messages) ? saved.messages : [],
    share: saved.share === "goals" || saved.share === "today" ? saved.share : "none",
  };
}

export function useChat(uid: string): Chat {
  return useSyncExternalStore(
    (watch) => {
      watchers.add(watch);
      return () => watchers.delete(watch);
    },
    () => {
      open(uid);
      return chat;
    },
    () => EMPTY,
  );
}

export function setShare(share: Share) {
  update({ share });
  keep();
}

export function clearChat() {
  stopper?.abort();
  update({ messages: [], busy: false, error: "" });
  keep();
}

/** Remembers what happened to a card, so it can't be used twice. */
export function settleCard(messageId: string, kind: LogCard["kind"], state: "logged" | "skipped") {
  update({
    messages: chat.messages.map((m) => (m.id === messageId ? { ...m, cards: m.cards?.map((c) => (c.kind === kind ? { ...c, state } : c)) } : m)),
  });
  keep();
}

export const stopAnswer = () => stopper?.abort();

export function say(text: string) {
  if (chat.busy) return;
  const urgent = urgentNote(text);
  const mine: ChatMessage = { id: crypto.randomUUID(), role: "user", text, note: urgent?.note, kept: urgent?.stop };
  update({ messages: [...chat.messages, mine], error: "" });
  keep();
  if (!urgent?.stop) void answer();
}

/** Asks for an answer to the last message. Also used to try again. */
export async function answer() {
  if (chat.busy) return;
  const mine = (stopper = new AbortController());
  const reply: ChatMessage = { id: crypto.randomUUID(), role: "assistant", text: "" };
  const day = today();
  const recent = chat.messages.filter((m) => !m.kept && (m.text || m.cards?.length)).slice(-CHAT.sent);
  const history = recent.map((m) => ({ role: m.role, content: [m.text.slice(0, 5000), ...(m.cards ?? []).map(cardLine)].join("\n").trim() }));
  const logged = recent.flatMap((m) => m.cards ?? []).filter((c) => c.state === "logged").map((c) => cardLine(c).slice(5, -1));
  while (history[0]?.role === "assistant") history.shift();
  update({ busy: true, error: "" });

  const show = () => {
    const rest = chat.messages.filter((m) => m.id !== reply.id);
    update({ messages: reply.text || reply.note || reply.cards ? [...rest, { ...reply }] : rest });
  };
  let error = "";
  try {
    const res = await request("/api/ai/coach", { method: "POST", large: true, signal: mine.signal, body: { share: chat.share, messages: history, logged } });
    const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
    let all = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done || mine !== stopper || mine.signal.aborted) break;
      all += value;
      const [words, note] = all.split(NOTE_MARK);
      reply.text = plainText(words);
      reply.note = note;
      // Read once, so a card keeps its ids while more words arrive.
      const cards = readCards(words, day, () => crypto.randomUUID());
      if (cards.length > (reply.cards?.length ?? 0)) reply.cards = [...(reply.cards ?? []), ...cards.filter((c) => !reply.cards?.some((r) => r.kind === c.kind))];
      show();
    }
    if (!reply.cards && !reply.note && claimsLogged(reply.text)) {
      reply.note = "Nothing was logged. The coach can't save anything by itself. Ask again, or use the Log tab.";
      show();
    }
    if (!reply.text && !reply.cards && !mine.signal.aborted) error = "The AI sent an empty answer. Try again.";
  } catch (e) {
    if (!mine.signal.aborted) error = reply.text || reply.cards ? "The answer was cut off." : (e as Error).message;
  }
  // Clearing the chat or signing in as someone else has already moved on.
  if (mine !== stopper || !chat.busy) return;
  update({ busy: false, error });
  keep();
}
