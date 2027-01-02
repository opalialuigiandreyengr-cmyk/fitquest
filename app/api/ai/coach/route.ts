import { loadAi, OPENROUTER_URL } from "@/lib/ai-server";
import { answerNote, coachMessages, coachSchema, NOTE_MARK, plainText, urgentNote } from "@/lib/coach";
import { today } from "@/lib/date";
import type { Hero } from "@/lib/hero";
import { askLive } from "@/lib/openrouter";
import type { QuestDay } from "@/lib/quests";
import { db, fail, withGuest } from "@/lib/server";

export const maxDuration = 60;

/** Answers a chat as plain text, piece by piece. It can't change anything, and the chat isn't stored here. */
export function POST(req: Request) {
  return withGuest(req, async (uid) => {
    const parsed = coachSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, "That message wasn't valid. Keep it under 1,000 characters.");
    const input = parsed.data;
    // The app stops these before sending. This is the backstop.
    if (input.messages.some((m) => m.role === "user" && urgentNote(m.content)?.stop)) return fail(400, "This needs a person, not an AI. Call 1553 or 911.");

    const user = db().doc(`users/${uid}`);
    const [{ key, model }, heroSnap, daySnap] = await Promise.all([
      loadAi(uid),
      user.get(),
      input.share === "today" ? user.collection("days").doc(today()).get() : null,
    ]);
    const hero = heroSnap.data() as Hero | undefined;
    if (!hero) return fail(409, "Create your hero first.");
    if (!key) return fail(404, "Add your OpenRouter key in Settings first.");

    const messages = coachMessages(input, hero, (daySnap?.data() as QuestDay | undefined) ?? null);
    const result = await askLive({ key, model, messages, baseUrl: OPENROUTER_URL, timeoutMs: 55_000, signal: req.signal });
    if ("error" in result) return fail(result.status, result.error);

    const text = new TextEncoder();
    let answer = "";
    const body = result.pieces.pipeThrough(
      new TransformStream<string, Uint8Array>({
        transform(piece, out) {
          answer += piece;
          out.enqueue(text.encode(piece));
        },
        flush(out) {
          const note = answerNote(plainText(answer), hero);
          if (note) out.enqueue(text.encode(NOTE_MARK + note));
        },
      }),
    );
    return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store, no-transform" } });
  });
}
