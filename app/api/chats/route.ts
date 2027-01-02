import { deleteChats, listChats } from "@/lib/chats-server";
import { withGuest } from "@/lib/server";

export const GET = (req: Request) => withGuest(req, async (uid) => Response.json(await listChats(uid)));

/** Deletes every saved chat. */
export const DELETE = (req: Request) =>
  withGuest(req, async (uid) => {
    await deleteChats(uid);
    return Response.json({ ok: true });
  });
