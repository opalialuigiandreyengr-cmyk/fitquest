import { z } from "zod";
import { changeToday } from "@/lib/day-server";
import { addWorkout, featsFrom, pastFrom } from "@/lib/feats";
import { grow } from "@/lib/growth";
import type { QuestDay } from "@/lib/quests";
import { db, fail, withGuest } from "@/lib/server";
import { FEELS, finishWorkout, KG_LIMITS, moveOf, MOVES, type Feel, type MoveId } from "@/lib/workout";

const bodySchema = z
  .object({
    day: z.string(), late: z.boolean().optional(),
    planned: z.int().min(1).max(60),
    minutes: z.int().min(0).max(300),
    feel: z.enum(Object.keys(FEELS) as [Feel, ...Feel[]]).optional(),
    moves: z
      .array(z.object({ id: z.enum(Object.keys(MOVES) as [MoveId, ...MoveId[]]), sets: z.array(z.int().min(1).max(600)).min(1).max(10), kg: z.array(z.number().min(0).max(KG_LIMITS.max)).optional(), aim: z.object({ sets: z.int().min(1).max(10), amount: z.int().min(1).max(600) }).optional() }))
      .min(1)
      .max(12),
  })
  .refine((w) => w.moves.every((m) => !m.kg || m.kg.length === m.sets.length))
  // Half the gate is enough, so stopping early for pain or time still counts.
  .refine((w) => w.moves.reduce((n, m) => n + m.sets.length, 0) * 2 >= w.planned);

/** Saves today's cleared gate. Repeating it never pays twice. */
export function POST(req: Request) {
  return withGuest(req, async (uid) => {
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, "That workout couldn't be saved. Finish at least half the sets first.");
    const { day, minutes, feel } = parsed.data;
    const moves = parsed.data.moves.map(({ id, sets, kg, aim }) => ({
      id, sets, ...(aim && moveOf(id).slot !== "stretch" && { aim }), ...(kg?.some(Boolean) && moveOf(id).load && { kg: kg.map((n) => Math.round(n * 10) / 10) }),
    }));
    const workout = { minutes, moves, ...(feel && { feel }) };
    // Workouts from before records existed are counted in once.
    const ref = db().doc(`users/${uid}`);
    const known = (await ref.get()).get("feats");
    const old = known ? [] : (await ref.collection("days").where("workout.minutes", ">=", 0).get()).docs;
    const before = featsFrom(pastFrom(old.map((d) => [d.id, d.data() as QuestDay])));
    return changeToday(uid, parsed.data, (hero, current) => {
      const result = finishWorkout(hero.progress, current, workout);
      if (!result) return null;
      const feats = hero.feats ?? before;
      return { ...result, hero: { feats: { ...addWorkout(feats, workout, day), next: grow(feats, workout, day, hero.profile) } } };
    });
  });
}
