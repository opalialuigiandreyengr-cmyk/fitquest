import { FieldPath } from "firebase-admin/firestore";
import { z } from "zod";
import { loadAi, OPENROUTER_URL } from "@/lib/ai-server";
import { today } from "@/lib/date";
import { weekGrid, weekStart } from "@/lib/feats";
import type { Hero } from "@/lib/hero";
import { ask } from "@/lib/openrouter";
import type { QuestDay } from "@/lib/quests";
import { reportOf } from "@/lib/report";
import { db, fail, withGuest } from "@/lib/server";
import { readTips, tipFacts, TIPS_BACK, TIPS_FORMAT, tipsMessages } from "@/lib/tips";

// Free models can be slow.
export const maxDuration = 60;
const BUDGET_MS = 50_000;

/** `week` is its Monday, so a tap just after midnight can't ask about another week than the one on the screen. */
const bodySchema = z.object({ week: z.string() });

/** Two short notes about one week. It saves nothing, and works the week out itself instead of trusting the phone. */
export function POST(req: Request) {
  return withGuest(req, async (uid) => {
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    const day = today();
    const back = Array.from({ length: TIPS_BACK + 1 }, (_, i) => i).find((i) => weekStart(day, i) === parsed.data?.week);
    if (back === undefined) return fail(400, "Tips are only for this week and last week.");

    const user = db().doc(`users/${uid}`), [lastWeek] = weekGrid(day, back + 2);
    const [{ key, model }, heroSnap, daySnaps] = await Promise.all([
      loadAi(uid),
      user.get(),
      user.collection("days").where(FieldPath.documentId(), ">=", lastWeek[0]).get(),
    ]);
    const hero = heroSnap.data() as Hero | undefined;
    if (!hero) return fail(409, "Create your hero first.");
    if (!key) return fail(404, "Add your OpenRouter key in Settings first.");

    const days = Object.fromEntries(daySnaps.docs.map((d) => [d.id, d.data() as QuestDay]));
    // Only whole weeks are compared, as in the report.
    const before = back && lastWeek[0] >= hero.startedOn ? reportOf(hero, day, back + 1, days) : null;
    const facts = tipFacts(reportOf(hero, day, back, days), before, hero);
    if (!facts) return fail(409, "Tips need at least 3 days and a cleared quest to go on.");

    const started = Date.now();
    for (let tries = 0; tries < 2; tries++) {
      const left = BUDGET_MS - (Date.now() - started);
      if (tries > 0 && left < 25_000) break;
      const result = await ask({ key, model, messages: tipsMessages(facts, back > 0), format: TIPS_FORMAT, baseUrl: OPENROUTER_URL, timeoutMs: left });
      if ("error" in result) return fail(result.status, result.error);
      const tips = readTips(result.answer, facts, hero);
      if (tips) return Response.json({ ...tips, facts: facts.join("\n") });
    }
    return fail(502, "The AI's tips didn't pass our checks. Try again, or choose another model in Settings.");
  });
}
