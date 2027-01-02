import { z } from "zod";
import { changeToday } from "@/lib/day-server";
import { addWorkout, featsFrom, pastFrom } from "@/lib/feats";
import type { QuestDay } from "@/lib/quests";
import { db, fail, withGuest } from "@/lib/server";
import { finishWorkout, MOVES, type MoveId } from "@/lib/workout";

const bodySchema = z
  .object({
    day: z.string(),
    planned: z.int().min(1).max(60),
    minutes: z.int().min(0).max(300),
    moves: z
      .array(z.object({ id: z.enum(Object.keys(MOVES) as [MoveId, ...MoveId[]]), sets: z.array(z.int().min(1).max(600)).min(1).max(10) }))
      .min(1)
      .max(12),
  })
  // Half the gate is enough, so stopping early for pain or time still counts.
  .refine((w) => w.moves.reduce((n, m) => n + m.sets.length, 0) * 2 >= w.planned);

/** Saves today's cleared gate. Repeating it never pays twice. */
export function POST(req: Request) {
  return withGuest(req, async (uid) => {
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, "That workout couldn't be saved. Finish at least half the sets first.");
    const { day, minutes, moves } = parsed.data;
    const workout = { minutes, moves };
    // Workouts from before records existed are counted in once.
    const ref = db().doc(`users/${uid}`);
    const known = (await ref.get()).get("feats");
    const old = known ? [] : (await ref.collection("days").where("workout.minutes", ">=", 0).get()).docs;
    const before = featsFrom(pastFrom(old.map((d) => [d.id, d.data() as QuestDay])));
    return changeToday(uid, day, (hero, current) => {
      const result = finishWorkout(hero.progress, current, workout);
      return result && { ...result, hero: { feats: addWorkout(hero.feats ?? before, workout, day) } };
    });
  });
}
