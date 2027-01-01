import { z } from "zod";
import { freeModels, loadAi, OPENROUTER_URL } from "@/lib/ai-server";
import { ESTIMATE_FORMAT, estimateMessages, MAX_PHOTO, MEAL_TEXT, PHOTO_PATTERN, readEstimate } from "@/lib/estimate";
import { foodList } from "@/lib/foods";
import type { Hero } from "@/lib/hero";
import { ask, AUTO_MODEL } from "@/lib/openrouter";
import { db, fail, withGuest } from "@/lib/server";

// Free models can be slow.
export const maxDuration = 60;
const BUDGET_MS = 50_000;

const bodySchema = z.union([
  // The length is checked before the pattern, so a huge body is refused cheaply.
  z.object({ photo: z.string().max(MAX_PHOTO).regex(PHOTO_PATTERN), text: z.string().trim().max(MEAL_TEXT.max).default("") }),
  z.object({ photo: z.undefined().optional(), text: z.string().trim().min(MEAL_TEXT.min).max(MEAL_TEXT.max) }),
]);

/** The chosen model, or Automatic when that one can't see photos. */
async function photoModel(model: string): Promise<string> {
  return (await freeModels())?.find((m) => m.id === model)?.photos ? model : AUTO_MODEL;
}

/** Estimates a typed or photographed meal. It saves nothing, not even the photo: the person checks and logs it. */
export function POST(req: Request) {
  return withGuest(req, async (uid) => {
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, `Add a photo, or describe your meal in ${MEAL_TEXT.min} to ${MEAL_TEXT.max} characters.`);

    const [{ key, model }, heroSnap] = await Promise.all([loadAi(uid), db().doc(`users/${uid}`).get()]);
    const hero = heroSnap.data() as Hero | undefined;
    if (!hero) return fail(409, "Create your hero first.");
    if (!key) return fail(404, "Add your OpenRouter key in Settings first.");

    const started = Date.now();
    const { text, photo } = parsed.data;
    const useModel = photo ? await photoModel(model) : model;
    // Only the photo, the typed text and our starter list are sent. Never add the name, email or profile here.
    const messages = estimateMessages(text, photo);
    for (let tries = 0; tries < 2; tries++) {
      const left = BUDGET_MS - (Date.now() - started);
      if (tries > 0 && left < 25_000) break;
      const result = await ask({ key, model: useModel, messages, format: ESTIMATE_FORMAT, baseUrl: OPENROUTER_URL, timeoutMs: left });
      if ("error" in result) return fail(result.status, result.error);
      const items = readEstimate(result.answer, foodList(hero.foods), () => crypto.randomUUID());
      if (items) return Response.json({ items });
    }
    return fail(502, "The AI's answer didn't make sense. Try again, or choose another model in Settings.");
  });
}
