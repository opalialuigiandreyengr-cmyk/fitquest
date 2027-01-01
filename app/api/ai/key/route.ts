import { z } from "zod";
import { deleteKey, loadKey, OPENROUTER_URL, saveKey } from "@/lib/ai-server";
import { checkKey, keySchema } from "@/lib/openrouter";
import { fail, withCaller } from "@/lib/server";

const bodySchema = z.object({ key: keySchema });

/** Runs for guests on the list only. No response here may ever contain the key. */
const forGuest = (req: Request, handler: (uid: string) => Promise<Response>) =>
  withCaller(req, async ({ uid, allowed }) =>
    allowed ? handler(uid) : fail(403, "This account isn't on the guest list yet."),
  );

/** Says whether a key is saved. */
export function GET(req: Request) {
  return forGuest(req, async (uid) => Response.json({ saved: (await loadKey(uid)) !== null }));
}

/** Checks a new key with OpenRouter, then saves it encrypted. */
export function PUT(req: Request) {
  return forGuest(req, async (uid) => {
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, "That doesn't look like an OpenRouter key. It starts with sk-or-.");
    const result = await checkKey(parsed.data.key, OPENROUTER_URL);
    if ("error" in result) return fail(result.status, result.error);
    await saveKey(uid, parsed.data.key);
    return Response.json(result.info);
  });
}

/** Checks the saved key again. */
export function POST(req: Request) {
  return forGuest(req, async (uid) => {
    const key = await loadKey(uid);
    if (!key) return fail(404, "No key is saved. Add one first.");
    const result = await checkKey(key, OPENROUTER_URL);
    return "error" in result ? fail(result.status, result.error) : Response.json(result.info);
  });
}

export function DELETE(req: Request) {
  return forGuest(req, async (uid) => {
    await deleteKey(uid);
    return Response.json({ ok: true });
  });
}
