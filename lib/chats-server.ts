import "server-only";
import { CHAT_SPACE, mergeMessages, titleOf, type ChatInfo, type ChatList, type ChatMessage } from "./chats";
import { db } from "./server";

// The security rules give browsers no access to either place, so chats only travel through our API.
// The index keeps the list and the space used in one small document, so neither needs every chat read.
const indexRef = (uid: string) => db().doc(`users/${uid}/private/chats`);
const chatRef = (uid: string, id: string) => db().doc(`users/${uid}/chats/${id}`);

type Index = { chats?: Record<string, Omit<ChatInfo, "id">> };
const usedBy = (chats: NonNullable<Index["chats"]>) => Object.values(chats).reduce((sum, c) => sum + c.bytes, 0);
const read = (data: unknown): ChatMessage[] => JSON.parse((data as { messages?: string } | undefined)?.messages ?? "[]");

export async function listChats(uid: string): Promise<ChatList> {
  const chats = ((await indexRef(uid).get()).data() as Index | undefined)?.chats ?? {};
  return {
    chats: Object.entries(chats).map(([id, c]) => ({ id, ...c })).sort((a, b) => b.at - a.at),
    used: usedBy(chats),
  };
}

/** Null when there is no such chat. */
export async function loadChat(uid: string, id: string): Promise<ChatMessage[] | null> {
  const snap = await chatRef(uid, id).get();
  return snap.exists ? read(snap.data()) : null;
}

export type Saved = { ok: true } | { ok: false; reason: "space" | "chats" | "long" };

/** Saves a chat, joined with what is already there. */
export async function saveChat(uid: string, id: string, messages: ChatMessage[]): Promise<Saved> {
  return db().runTransaction(async (tx) => {
    const [indexSnap, chatSnap] = await tx.getAll(indexRef(uid), chatRef(uid, id));
    const chats = (indexSnap.data() as Index | undefined)?.chats ?? {};
    const all = mergeMessages(read(chatSnap.data()), messages);
    const text = JSON.stringify(all);
    const bytes = Buffer.byteLength(text);
    if (bytes > CHAT_SPACE.chat) return { ok: false, reason: "long" };
    if (!chats[id] && Object.keys(chats).length >= CHAT_SPACE.chats) return { ok: false, reason: "chats" };
    if (usedBy(chats) - (chats[id]?.bytes ?? 0) + bytes > CHAT_SPACE.total) return { ok: false, reason: "space" };
    tx.set(chatRef(uid, id), { messages: text });
    tx.set(indexRef(uid), { chats: { ...chats, [id]: { title: titleOf(all), count: all.length, bytes, at: Date.now() } } });
    return { ok: true };
  });
}

/** Deletes one chat, or all of them. Deleting one that is already gone is fine. */
export async function deleteChats(uid: string, only?: string): Promise<void> {
  await db().runTransaction(async (tx) => {
    const chats = { ...((await tx.get(indexRef(uid))).data() as Index | undefined)?.chats };
    for (const id of only ? [only] : Object.keys(chats)) {
      tx.delete(chatRef(uid, id));
      delete chats[id];
    }
    tx.set(indexRef(uid), { chats });
  });
}
