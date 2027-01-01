import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { foodSchema, isStarter, MAX_FAVORITES, MAX_OWN_FOODS, saveFood, setFavorite } from "@/lib/foods";
import type { Hero } from "@/lib/hero";
import { db, fail, withCaller } from "@/lib/server";

const id = z.string().max(40);
const bodySchema = z.union([
  z.object({ save: foodSchema }),
  z.object({ remove: id }),
  z.object({ favorite: id, on: z.boolean() }),
]);

/** Saves or removes one of the hero's own foods, or stars a food. Meals already logged keep their numbers. */
export function POST(req: Request) {
  return withCaller(req, async ({ uid, allowed }) => {
    if (!allowed) return fail(403, "This account isn't on the guest list yet.");
    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return fail(400, "That food wasn't valid. Check its name, calories and protein.");

    const body = parsed.data;
    const heroRef = db().doc(`users/${uid}`);
    return db().runTransaction(async (tx) => {
      const hero = (await tx.get(heroRef)).data() as Hero | undefined;
      if (!hero) return fail(409, "Create your hero first.");
      const updatedAt = FieldValue.serverTimestamp();

      if ("favorite" in body) {
        const known = isStarter(body.favorite) || hero.foods?.some((f) => f.id === body.favorite);
        if (body.on && !known) return fail(400, "That food isn't on your list.");
        const favoriteFoods = setFavorite(hero.favoriteFoods, body.favorite, body.on);
        if (!favoriteFoods) return fail(400, `You can have up to ${MAX_FAVORITES} favorites. Remove one first.`);
        tx.update(heroRef, { favoriteFoods, updatedAt });
        return Response.json({ ok: true });
      }

      const foods = "save" in body ? saveFood(hero.foods, body.save) : (hero.foods ?? []).filter((f) => f.id !== body.remove);
      if (!foods) return fail(400, `You can keep up to ${MAX_OWN_FOODS} foods. Delete one first.`);
      // A deleted food loses its star too. A starter food only goes back to its original numbers.
      const gone = "remove" in body && !isStarter(body.remove) && setFavorite(hero.favoriteFoods, body.remove, false);
      tx.update(heroRef, { foods, ...(gone && { favoriteFoods: gone }), updatedAt });
      return Response.json({ ok: true });
    });
  });
}
