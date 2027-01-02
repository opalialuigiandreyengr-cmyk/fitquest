import { z } from "zod";
import type { Hero } from "./hero";
import { MAX_SHIELDS, streakNow, streakOn } from "./streak";

/** Colours for the hero's portrait and blade. `sky` and `ray` are behind the face, `glow` is the blade. */
export const AURAS = {
  ember: { label: "Ember", price: 150, sky: "#8a1f16", ray: "#e0542a", glow: "#ff8a3d" },
  jade: { label: "Jade", price: 150, sky: "#0c5a3c", ray: "#23a765", glow: "#58f0a0" },
  sakura: { label: "Sakura", price: 200, sky: "#8a2460", ray: "#e0609f", glow: "#ff8fd0" },
  void: { label: "Void", price: 300, sky: "#1b0f3f", ray: "#6433c9", glow: "#a96bff" },
  royal: { label: "Royal gold", price: 500, sky: "#7a4a08", ray: "#e0a21e", glow: "#ffd35c" },
} as const;
export type AuraId = keyof typeof AURAS;
export const AURA_IDS = Object.keys(AURAS) as [AuraId, ...AuraId[]];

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
export type Shop = { auras?: AuraId[]; wearing?: AuraId; treats?: Treat[]; receipts?: Receipt[] };

const id = z.uuid();
export const treatSchema = z.object({
  name: z.string().trim().min(2, "Give it a name.").max(40, "Keep it under 40 characters."),
  price: z.coerce.number("Enter a price in gold.").int("Use whole gold.").min(10, "Use at least 10 gold.").max(9999, "Use at most 9,999 gold."),
});
export const actionSchema = z.discriminatedUnion("do", [
  z.object({ do: z.literal("shield"), id }),
  z.object({ do: z.literal("aura"), id, aura: z.enum(AURA_IDS) }),
  z.object({ do: z.literal("wear"), aura: z.enum(AURA_IDS).nullable() }),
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
  const { auras = [], treats = [], receipts = [] } = shop;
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
    case "aura":
      if (auras.includes(a.aura)) return null;
      return pay({ id: a.id, name: `${AURAS[a.aura].label} aura`, price: AURAS[a.aura].price }, { auras: [...auras, a.aura], wearing: a.aura });
    case "wear": {
      if (a.aura && !auras.includes(a.aura)) return "You don't own that aura yet.";
      if ((shop.wearing ?? null) === a.aura) return null;
      const { wearing: _, ...rest } = shop;
      return { shop: { ...rest, ...(a.aura && { wearing: a.aura }) } };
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
