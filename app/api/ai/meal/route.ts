import { z } from "zod";
import { loadAi, OPENROUTER_URL } from "@/lib/ai-server";
import { ESTIMATE_FORMAT, estimateMessages, MEAL_TEXT, readEstimate } from "@/lib/estimate";
import { foodList } from "@/lib/foods";
import type { Hero } from "@/lib/hero";
import { ask } from "@/lib/openrouter";
import { db, fail, withGuest } from "@/lib/server";

// Free models can be slow.
export const maxDuration = 60;
const BUDGET_MS = 50_000;

const bodySchema = z.object({ text: z.string().trim().min(MEAL_TEXT.min).max(MEAL_TEXT.max) });

/** Estimates a typed meal. It saves nothing: the person checks the result and logs it themselves. */
export function POST(req: Request) {
  return withGuest(req, async (uid) => {
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, `Describe your meal in ${MEAL_TEXT.min} to ${MEAL_TEXT.max} characters.`);

    const [{ key, model }, heroSnap] = await Promise.all([loadAi(uid), db().doc(`users/${uid}`).get()]);
    const hero = heroSnap.data() as Hero | undefined;
    if (!hero) return fail(409, "Create your hero first.");
    if (!key) return fail(404, "Add your OpenRouter key in Settings first.");

    const started = Date.now();
    // Only the typed text and our starter list are sent. Never add the name, email or profile here.
    const messages = estimateMessages(parsed.data.text);
    for (let tries = 0; tries < 2; tries++) {
      const left = BUDGET_MS - (Date.now() - started);
      if (tries > 0 && left < 25_000) break;
      const result = await ask({ key, model, messages, format: ESTIMATE_FORMAT, baseUrl: OPENROUTER_URL, timeoutMs: left });
      if ("error" in result) return fail(result.status, result.error);
      const items = readEstimate(result.answer, foodList(hero.foods), () => crypto.randomUUID());
      if (items) return Response.json({ items });
    }
    return fail(502, "The AI's answer didn't make sense. Try again, or choose another model in Settings.");
  });
}
