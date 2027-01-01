import { z } from "zod";
import { deleteKey, loadAi, OPENROUTER_URL, saveKey } from "@/lib/ai-server";
import { checkKey, keySchema } from "@/lib/openrouter";
import { fail, withGuest } from "@/lib/server";

const bodySchema = z.object({ key: keySchema });

// No response in this file may ever contain the key.

/** Says whether a key is saved. */
export function GET(req: Request) {
  return withGuest(req, async (uid) => Response.json({ saved: (await loadAi(uid)).key !== null }));
}

/** Checks a new key with OpenRouter, then saves it encrypted. */
export function PUT(req: Request) {
  return withGuest(req, async (uid) => {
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
  return withGuest(req, async (uid) => {
    const { key } = await loadAi(uid);
    if (!key) return fail(404, "No key is saved. Add one first.");
    const result = await checkKey(key, OPENROUTER_URL);
    return "error" in result ? fail(result.status, result.error) : Response.json(result.info);
  });
}

export function DELETE(req: Request) {
  return withGuest(req, async (uid) => {
    await deleteKey(uid);
    return Response.json({ ok: true });
  });
}
