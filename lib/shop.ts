import { z } from "zod";
import type { Hero } from "./hero";
import { MAX_SHIELDS, streakNow, streakOn } from "./streak";

/** Colours for the hero's portrait and blade. `sky` and `ray` are behind the face, `glow` is the blade. */
export const AURAS = {
  ember: { label: "Ember", about: "Warm as a coal that won't go out.", price: 150, sky: "#8a1f16", ray: "#e0542a", glow: "#ff8a3d" },
  jade: { label: "Jade", about: "Deep forest green.", price: 150, sky: "#0c5a3c", ray: "#23a765", glow: "#58f0a0" },
  sakura: { label: "Sakura", about: "Petals in the wind.", price: 200, sky: "#8a2460", ray: "#e0609f", glow: "#ff8fd0" },
  void: { label: "Void", about: "The colour between stars.", price: 300, sky: "#1b0f3f", ray: "#6433c9", glow: "#a96bff" },
  royal: { label: "Royal gold", about: "For a hunter who earned it.", price: 500, sky: "#7a4a08", ray: "#e0a21e", glow: "#ffd35c" },
} as const;
/** Blades for the hero's hand. `glow` is the light around the blade, unless an aura colours it. */
export const BLADES = {
  kampilan: { label: "Kampilan", price: 200, glow: "#8fd8ff", about: "A long Filipino war sword, broad at the tip, with a forked hilt." },
  kalis: { label: "Fire kalis", price: 300, glow: "#ff8a3d", about: "The wavy Filipino blade, still hot from the forge." },
  frost: { label: "Frost shard", price: 400, glow: "#7fe0ff", about: "Grown from ice that never melts." },
  moon: { label: "Moon scythe", price: 600, glow: "#a96bff", about: "A crescent moon on a long staff." },
  dawn: { label: "Dawn greatsword", price: 900, glow: "#ffd35c", about: "Broad and bright, with a line of morning light inside." },
} as const;
/** Clothes, drawn on the portrait, in the fights, and as colours on the exercise figure. */
export const OUTFITS = {
  wanderer: { label: "Salakot wanderer", price: 300, about: "A salakot against the sun, a shawl and a sash for the road." },
  wolf: { label: "Wolf pelt", price: 450, about: "A hood with ears and a thick mantle of fur." },
  eclipse: { label: "Eclipse plate", price: 700, about: "Dark armour with horns, spikes and a spine of crystal." },
  sun: { label: "Sun regalia", price: 1000, about: "White and gold, with feathers and a halo." },
} as const;
export type AuraId = keyof typeof AURAS;
export type BladeId = keyof typeof BLADES;
export type OutfitId = keyof typeof OUTFITS;

export type GearKind = "aura" | "blade" | "outfit";
type Gear = { label: string; price: number; about: string };
export const GEAR: Record<GearKind, Record<string, Gear>> = { aura: AURAS, blade: BLADES, outfit: OUTFITS };
/** Where the shop keeps what is owned and what is worn. */
export const OWNED = { aura: "auras", blade: "blades", outfit: "outfits" } as const;
export const WORN = { aura: "wearing", blade: "blade", outfit: "outfit" } as const;
export const gearName = (kind: GearKind, item: string) => `${GEAR[kind][item].label}${kind === "aura" ? " aura" : ""}`;

export const SHIELD_PRICE = 120;
export const MAX_TREATS = 12;
export const TREAT_IDEAS = [
  { name: "Movie night", price: 150 },
  { name: "One hour of games", price: 80 },
  { name: "Massage", price: 500 },
  { name: "New workout shirt", price: 600 },
] as const;
const KEEP = 30;

/** A real-life reward the hero promised themselves. */
export type Treat = { id: string; name: string; price: number };
/** `treat` is set for real-life rewards, which can be undone on the same day. */
export type Receipt = { id: string; name: string; price: number; day: string; treat?: boolean };
/** The hero's `shop`. */
export type Shop = { auras?: AuraId[]; wearing?: AuraId; blades?: BladeId[]; blade?: BladeId; outfits?: OutfitId[]; outfit?: OutfitId; treats?: Treat[]; receipts?: Receipt[] };

const id = z.uuid();
const kind = z.enum(["aura", "blade", "outfit"]);
export const treatSchema = z.object({
  name: z.string().trim().min(2, "Give it a name.").max(40, "Keep it under 40 characters."),
  price: z.coerce.number("Enter a price in gold.").int("Use whole gold.").min(10, "Use at least 10 gold.").max(9999, "Use at most 9,999 gold."),
});
export const actionSchema = z.discriminatedUnion("do", [
  z.object({ do: z.literal("shield"), id }),
  z.object({ do: z.literal("gear"), id, kind, item: z.string() }),
  z.object({ do: z.literal("wear"), kind, item: z.string().nullable() }),
  z.object({ do: z.literal("add"), id, treat: treatSchema }),
  z.object({ do: z.literal("remove"), id }),
  z.object({ do: z.literal("treat"), id, treat: id }),
  z.object({ do: z.literal("undo"), id }),
]);
export type ShopAction = z.infer<typeof actionSchema>;

export const shieldsNow = (hero: Pick<Hero, "streak">, day: string) => streakNow(streakOn(hero.streak, day)).shields;

type Result = Partial<Pick<Hero, "progress" | "streak" | "shop">>;

/** What an action changes. Null means it is already done, so a retry never pays twice. Text says why it can't be done. */
export function shopChange(hero: Pick<Hero, "progress" | "streak" | "shop">, day: string, a: ShopAction): Result | string | null {
  const shop = hero.shop ?? {};
  const { treats = [], receipts = [] } = shop;
  const { gold } = hero.progress;

  const pay = (item: Omit<Receipt, "day">, more: Shop = {}): Result | string => {
    if (gold < item.price) return `You need ${item.price - gold} more gold for that.`;
    return {
      progress: { ...hero.progress, gold: gold - item.price },
      shop: { ...shop, ...more, receipts: [{ ...item, day }, ...receipts].slice(0, KEEP) },
    };
  };

  switch (a.do) {
    case "shield": {
      if (receipts.some((r) => r.id === a.id)) return null;
      if (shieldsNow(hero, day) >= MAX_SHIELDS) return `You already carry ${MAX_SHIELDS} shields, the most you can hold.`;
      const paid = pay({ id: a.id, name: "Streak shield", price: SHIELD_PRICE });
      if (typeof paid === "string") return paid;
      const streak = streakOn(hero.streak, day);
      return { ...paid, streak: { ...streak, shields: streak.shields + 1 } };
    }
    case "gear": {
      if (!Object.hasOwn(GEAR[a.kind], a.item)) return "That isn't for sale.";
      const owned: string[] = shop[OWNED[a.kind]] ?? [];
      if (owned.includes(a.item)) return null;
      return pay({ id: a.id, name: gearName(a.kind, a.item), price: GEAR[a.kind][a.item].price }, { [OWNED[a.kind]]: [...owned, a.item], [WORN[a.kind]]: a.item });
    }
    case "wear": {
      const owned: string[] = shop[OWNED[a.kind]] ?? [], spot = WORN[a.kind];
      if (a.item && !owned.includes(a.item)) return "You don't own that yet.";
      if ((shop[spot] ?? null) === a.item) return null;
      const { [spot]: _, ...rest } = shop;
      return { shop: { ...rest, ...(a.item && { [spot]: a.item }) } };
    }
    case "add":
      if (treats.some((t) => t.id === a.id)) return null;
      if (treats.length >= MAX_TREATS) return `You can keep ${MAX_TREATS} rewards. Remove one first.`;
      return { shop: { ...shop, treats: [...treats, { id: a.id, ...a.treat }] } };
    case "remove":
      return treats.some((t) => t.id === a.id) ? { shop: { ...shop, treats: treats.filter((t) => t.id !== a.id) } } : null;
    case "treat": {
      if (receipts.some((r) => r.id === a.id)) return null;
      const treat = treats.find((t) => t.id === a.treat);
      return treat ? pay({ id: a.id, name: treat.name, price: treat.price, treat: true }) : "That reward is no longer on your list.";
    }
    case "undo": {
      const receipt = receipts.find((r) => r.id === a.id);
      if (!receipt) return null;
      if (!receipt.treat || receipt.day !== day) return "Only a real-life reward bought today can be undone.";
      return { progress: { ...hero.progress, gold: gold + receipt.price }, shop: { ...shop, receipts: receipts.filter((r) => r.id !== a.id) } };
    }
  }
}
