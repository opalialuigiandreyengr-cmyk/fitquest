import { z } from "zod";
import { freeModels, loadAi, saveModel } from "@/lib/ai-server";
import { AUTO_MODEL } from "@/lib/openrouter";
import { fail, withGuest } from "@/lib/server";

const unreachable = () => fail(502, "OpenRouter's model list couldn't be loaded. Try again in a few minutes.");

/** The chosen model and the free ones available today. */
export function GET(req: Request) {
  return withGuest(req, async (uid) => {
    const [{ model }, models] = await Promise.all([loadAi(uid), freeModels()]);
    return models ? Response.json({ model, models }) : unreachable();
  });
}

export function PUT(req: Request) {
  return withGuest(req, async (uid) => {
    const parsed = z.object({ model: z.string().max(120) }).safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, "That model wasn't valid.");
    const { model } = parsed.data;
    if (model !== AUTO_MODEL) {
      const models = await freeModels();
      if (!models) return unreachable();
      if (!models.some((m) => m.id === model)) return fail(400, "That isn't one of today's free models.");
    }
    if (!(await loadAi(uid)).key) return fail(404, "Add your OpenRouter key first.");
    await saveModel(uid, model);
    return Response.json({ ok: true });
  });
}
