"use client";

import { useSyncExternalStore } from "react";
import { isFull, mergeMessages, savable, type ChatMessage } from "@/lib/chats";
import { api, PHONE_KEY, send as request } from "@/lib/client";
import { cardLine, CHAT, claimsChanged, claimsLogged, NOTE_MARK, plainText, readCards, SHARE, urgentNote, type LogCard, type Share } from "@/lib/coach";
import type { PlanChange } from "@/lib/plan-change";
import { today } from "@/lib/date";

type Chat = { uid: string; id: string; messages: ChatMessage[]; share: Share; busy: boolean; error: string; unsaved: boolean; saveError: string };

/**
 * The open chat lives outside the page, so an answer keeps arriving while another tab is open.
 * It is kept on this phone and saved to the account after every change. `leave` in lib/client.ts
 * removes the phone's copy.
 */
let chat: Chat = { uid: "", id: "", messages: [], share: "none", busy: false, error: "", unsaved: false, saveError: "" };
let stopper: AbortController | undefined;
const watchers = new Set<() => void>();
const EMPTY = chat;

function update(patch: Partial<Chat>) {
  chat = { ...chat, ...patch };
  watchers.forEach((w) => w());
}

function keepOnPhone() {
  const { id, messages, share, unsaved } = chat;
  try {
    localStorage.setItem(`${PHONE_KEY}coach:${chat.uid}`, JSON.stringify({ id, messages, share, unsaved }));
  } catch {
    // Full or blocked storage only means this phone has no copy. The account still does.
  }
}

/** Counts changes worth saving. An answer that is still arriving isn't one. */
let revision = 0;

/** Call after every finished change to the messages. */
function keep() {
  revision++;
  update({ unsaved: savable(chat.messages).length > 0 });
  keepOnPhone();
  void save();
}

let saving: Promise<void> | undefined;

/** Saves the open chat to the account. Changes made meanwhile are saved right after. */
function save(): Promise<void> {
  saving ??= (async () => {
    while (chat.unsaved) {
      const { id, messages } = chat;
      const saved = revision;
      let saveError = "";
      try {
        const body = { messages: savable(messages).map(({ kept: _, ...m }) => ({ ...m, text: m.text.slice(0, 20_000) })) };
        await api(`/api/chats/${id}`, { method: "PUT", body, large: true });
      } catch (e) {
        saveError = (e as Error).message;
      }
      // Another chat was opened, or this one was deleted.
      if (chat.id !== id) continue;
      if (!saveError && revision !== saved) continue;
      update({ unsaved: !!saveError, saveError });
      keepOnPhone();
      if (saveError) break;
    }
  })().finally(() => {
    saving = undefined;
  });
  return saving;
}

/** Tries once more to save, and says whether everything is in the account. */
export async function finishSaving(uid: string): Promise<boolean> {
  open(uid);
  await save();
  return !chat.unsaved;
}

/** Catches up with the account when the app opens: another device may have changed or deleted this chat. */
async function catchUp() {
  if (chat.unsaved) return save();
  const { id, messages } = chat;
  if (!messages.length) return;
  const saved = await api<{ messages: ChatMessage[] | null }>(`/api/chats/${id}`).catch(() => undefined);
  if (!saved || chat.id !== id || chat.messages !== messages || !savable(messages).length) return;
  update(saved.messages ? { messages: mergeMessages(saved.messages, messages) } : { id: crypto.randomUUID(), messages: [] });
  keepOnPhone();
}

function open(uid: string) {
  if (chat.uid === uid) return;
  abandon();
  let phone: Partial<Chat> = {};
  try {
    phone = JSON.parse(localStorage.getItem(`${PHONE_KEY}coach:${uid}`) ?? "{}");
  } catch {}
  const messages = Array.isArray(phone.messages) ? phone.messages : [];
  chat = {
    ...EMPTY,
    uid,
    messages,
    id: phone.id || crypto.randomUUID(),
    share: typeof phone.share === "string" && Object.hasOwn(SHARE, phone.share) ? phone.share : "none",
    // Chats from before accounts kept them have no id, and aren't saved yet.
    unsaved: savable(messages).length > 0 && (phone.unsaved || !phone.id),
  };
  queueMicrotask(() => void catchUp());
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
  keepOnPhone();
}

/** Stops an answer that no longer has a place to go. */
function abandon() {
  stopper?.abort();
  stopper = undefined;
}

function replace(id: string, messages: ChatMessage[]) {
  update({ id, messages, busy: false, error: "", unsaved: false, saveError: "" });
  keepOnPhone();
}

/** Saves the open chat first, because replacing it removes it from this phone. */
async function leaveOpenChat() {
  if (chat.busy) {
    abandon();
    update({ busy: false });
    keep();
  }
  if (!(await finishSaving(chat.uid))) throw new Error(`The open chat isn't saved yet. ${chat.saveError}`);
}

export async function newChat() {
  await leaveOpenChat();
  replace(crypto.randomUUID(), []);
}

export async function openChat(id: string) {
  if (id === chat.id && chat.messages.length) return;
  const { messages } = await api<{ messages: ChatMessage[] | null }>(`/api/chats/${id}`);
  if (!messages) throw new Error("That chat was already deleted.");
  await leaveOpenChat();
  replace(id, messages);
}

/** Deletes one saved chat, or all of them, including the open one. */
export async function deleteChat(id?: string) {
  const isOpen = !id || id === chat.id;
  if (isOpen) {
    abandon();
    update({ busy: false });
    // A save on its way would bring the chat back.
    await saving;
  }
  await api(id ? `/api/chats/${id}` : "/api/chats", { method: "DELETE" });
  if (isOpen) replace(crypto.randomUUID(), []);
  else if (chat.unsaved) void save();
}

/** Remembers what happened to a card, so it can't be used twice. */
export function settleCard(messageId: string, kind: LogCard["kind"], state: "logged" | "skipped", from?: PlanChange) {
  update({
    messages: chat.messages.map((m) => (m.id === messageId ? { ...m, cards: m.cards?.map((c) => (c.kind === kind ? { ...c, state, ...(from && { from }) } : c)) } : m)),
  });
  keep();
}

export const stopAnswer = () => stopper?.abort();

export function say(text: string) {
  if (chat.busy || isFull(chat.messages)) return;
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
  const logged = recent.flatMap((m) => m.cards ?? []).filter((c) => c.state === "logged").map((c) => cardLine(c).replace(/\[(LOG )?|\]/g, ""));
  while (history[0]?.role === "assistant") history.shift();
  update({ busy: true, error: "" });

  const show = () => {
    // This chat was closed or deleted while the answer was arriving.
    if (mine !== stopper) return;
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
      // A plan has none, and its second line can still add to it.
      if (cards.length) reply.cards = cards.map((c) => (c.kind !== "plan" && reply.cards?.find((r) => r.kind === c.kind)) || c);
      show();
    }
    if (!reply.cards && !reply.note && claimsLogged(reply.text)) {
      reply.note = "Nothing was logged. The coach can't save anything by itself. Ask again, or use the Log tab.";
      show();
    }
    if (!reply.cards && !reply.note && claimsChanged(reply.text)) {
      reply.note = "Nothing was changed. The coach can't change your plan by itself. Ask it for a card to tap, or use Edit profile in the Hero tab.";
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
