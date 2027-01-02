import { z } from "zod";
import { changeToday } from "@/lib/day-server";
import { NOTE_MAX, setMood } from "@/lib/mood";
import { fail, withGuest } from "@/lib/server";

const bodySchema = z.object({
  day: z.string(), late: z.boolean().optional(),
  mood: z.object({ level: z.int().min(1).max(5).optional(), note: z.string().trim().max(NOTE_MAX).optional() }).nullable(),
});

/** Saves or removes how today feels. Sending the same mood again changes nothing. */
export function POST(req: Request) {
  return withGuest(req, async (uid) => {
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, `Pick how you feel, and keep the note under ${NOTE_MAX} characters.`);
    return changeToday(uid, parsed.data, (hero, day) => {
      const next = setMood(day, parsed.data.mood);
      return next && { progress: hero.progress, day: next };
    });
  });
}
