import { z } from "zod";
import { savable, savedChatSchema } from "@/lib/chats";
import { deleteChats, loadChat, saveChat } from "@/lib/chats-server";
import { fail, withGuest } from "@/lib/server";

type Context = { params: Promise<{ id: string }> };

const FULL = {
  space: "Your chat space is full, so this chat isn't saved. Delete old chats to make room.",
  chats: "You have 100 saved chats, so this one isn't saved. Delete old chats to make room.",
  long: "This chat is too long to save. Start a new one.",
};

/** Runs a handler with a checked chat id. */
const withChat = (req: Request, { params }: Context, handler: (uid: string, id: string) => Promise<Response>) =>
  withGuest(req, async (uid) => {
    const id = z.uuid().safeParse((await params).id);
    return id.success ? handler(uid, id.data) : fail(400, "That isn't a chat.");
  });

/** The chat's messages, or null when it has been deleted. */
export const GET = (req: Request, context: Context) =>
  withChat(req, context, async (uid, id) => Response.json({ messages: await loadChat(uid, id) }));

export const PUT = (req: Request, context: Context) =>
  withChat(req, context, async (uid, id) => {
    const parsed = savedChatSchema.safeParse(await req.json().catch(() => null));
    const messages = parsed.success ? savable(parsed.data.messages) : [];
    if (!messages.length) return fail(400, "That chat couldn't be saved.");
    const saved = await saveChat(uid, id, messages);
    return saved.ok ? Response.json({ ok: true }) : fail(saved.reason === "long" ? 413 : 507, FULL[saved.reason]);
  });

export const DELETE = (req: Request, context: Context) =>
  withChat(req, context, async (uid, id) => {
    await deleteChats(uid, id);
    return Response.json({ ok: true });
  });
