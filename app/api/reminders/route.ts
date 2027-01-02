import { z } from "zod";
import { canSendTo, clockRan, pushKeys, removePhones, savePhone, sendTest } from "@/lib/push-server";
import { goodTime } from "@/lib/reminders";
import { fail, withGuest } from "@/lib/server";

const endpoint = z.string().max(1000).refine(canSendTo);
const key = (bytes: number) => z.string().max(200).refine((k) => Buffer.from(k, "base64url").length === bytes);
const saveSchema = z.object({
  phone: z.object({ endpoint, keys: z.object({ p256dh: key(65), auth: key(16) }) }).optional(),
  reminders: z.object({ quests: z.boolean(), questsAt: z.string().refine(goodTime), water: z.boolean(), fast: z.boolean() }).optional(),
});
const phoneSchema = z.object({ endpoint });

/** The app's public push key, and when the reminder clock last ran. */
export const GET = (req: Request) => withGuest(req, async () => Response.json({ key: pushKeys().publicKey, ran: await clockRan() }));

/** Saves this phone, the choices, or both. */
export const PUT = (req: Request) => withGuest(req, async (uid) => {
  const parsed = saveSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400, "Those reminders can't be saved. Choose a time from 7 AM to 9:30 PM.");
  return (await savePhone(uid, parsed.data.phone, parsed.data.reminders)) ? Response.json({ ok: true }) : fail(409, "Create your hero first.");
});

/** Sends a test to one of the owner's own phones. */
export const POST = (req: Request) => withGuest(req, async (uid) => {
  const parsed = phoneSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400, "That phone can't be reached.");
  const result = await sendTest(uid, parsed.data.endpoint);
  if (result === "sent") return Response.json({ ok: true });
  return result === "gone" ? fail(409, "This phone's reminders have stopped. Turn them off and on again.") : fail(502, "The notification couldn't be sent. Try again in a minute.");
});

export const DELETE = (req: Request) => withGuest(req, async (uid) => {
  const parsed = phoneSchema.safeParse(await req.json().catch(() => null));
  if (parsed.success) await removePhones(uid, [parsed.data.endpoint]);
  return Response.json({ ok: true });
});
