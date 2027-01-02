import type { Hero } from "./hero";
import type { QuestDay } from "./quests";
import { streakNow } from "./streak";

/**
 * Badges are worked out from what the hero has done, so they are never given by hand and undoing a quest takes one
 * back. They pay no XP or gold. Never add one for weight, calories or fasting: those must not be something to win.
 */
export const BADGES = {
  streak: { label: "Streak", one: "day in a row", many: "days in a row", tiers: [[3, "Spark keeper"], [7, "Steadfast"], [30, "Unbroken"], [100, "Eternal flame"]] },
  quests: { label: "Quests", one: "quest cleared", many: "quests cleared", tiers: [[10, "Errand runner"], [100, "Questbound"], [500, "Tireless"], [1500, "Taskmaster"]] },
  full: { label: "Full clears", one: "day with every quest cleared", many: "days with every quest cleared", tiers: [[1, "Clean sweep"], [10, "Finisher"], [50, "Flawless"], [150, "Untouchable"]] },
  gates: { label: "Gates", one: "gate cleared", many: "gates cleared", tiers: [[1, "Gate opener"], [10, "Dungeon regular"], [50, "Gatebreaker"], [150, "Lord of gates"]] },
  bosses: { label: "Bosses", one: "weekly boss beaten", many: "weekly bosses beaten", tiers: [[1, "Giant slayer"], [5, "Beast hunter"], [15, "Titan's bane"], [40, "Kingbreaker"]] },
  steps: { label: "Steps", one: "day of walking your steps", many: "days of walking your steps", tiers: [[5, "Wanderer"], [30, "Pathfinder"], [100, "Trailblazer"], [250, "World walker"]] },
  water: { label: "Water", one: "day of drinking enough", many: "days of drinking enough", tiers: [[5, "Wellspring"], [30, "River walker"], [100, "Tidecaller"], [250, "Ocean heart"]] },
  protein: { label: "Protein", one: "day of reaching your protein", many: "days of reaching your protein", tiers: [[5, "Well fed"], [30, "Strong plate"], [100, "Power builder"], [250, "Body of steel"]] },
  sleep: { label: "Sleep", one: "night of 7 hours or more", many: "nights of 7 hours or more", tiers: [[5, "Dreamer"], [30, "Moonkeeper"], [100, "Night guardian"], [250, "Star sleeper"]] },
  level: { label: "Level", one: "", many: "", tiers: [[5, "Awakened"], [10, "Proven hunter"], [25, "Veteran"], [50, "Living legend"]] },
} as const satisfies Record<string, { label: string; one: string; many: string; tiers: readonly (readonly [at: number, name: string])[] }>;
export type Family = keyof typeof BADGES;
export const FAMILIES = Object.keys(BADGES) as Family[];

/** `id` is the family and the tier from 1 to 4, such as "streak-2". It is saved, so it must never change meaning. */
export type Badge = { id: string; family: Family; tier: number; at: number; name: string };
export const badgesOf = (family: Family): Badge[] => BADGES[family].tiers.map(([at, name], i) => ({ id: `${family}-${i + 1}`, family, tier: i + 1, at, name }));
export const ALL_BADGES = FAMILIES.flatMap(badgesOf);
export const badgeById = (id: string | undefined) => ALL_BADGES.find((b) => b.id === id);

/** All-time counts that the days would otherwise have to be read for. The hero's `tally`. */
export type Tally = { quests: number; full: number; steps: number; water: number; protein: number; sleep: number };
/** The hero's `badges`: the title worn, and the badges that were already looked at. */
export type Worn = { title?: string; seen?: string[] };
const COUNTED = ["steps", "water", "protein", "sleep"] as const;

export const noTally = (): Tally => ({ quests: 0, full: 0, steps: 0, water: 0, protein: 0, sleep: 0 });
type Day = Pick<QuestDay, "done" | "quests">;
function tallyOf(day: Day): Tally {
  const has = (id: string) => (day.done.includes(id) ? 1 : 0);
  return { quests: day.done.length, full: day.quests.length && day.done.length === day.quests.length ? 1 : 0, ...(Object.fromEntries(COUNTED.map((id) => [id, has(id)])) as Record<(typeof COUNTED)[number], number>) };
}
const join = (a: Tally, b: Tally, sign: 1 | -1) => Object.fromEntries((Object.keys(a) as (keyof Tally)[]).map((k) => [k, Math.max(0, a[k] + sign * b[k])])) as Tally;
/** The counts after one day changed. */
export const moveTally = (tally: Tally, before: Day, after: Day) => join(join(tally, tallyOf(after), 1), tallyOf(before), -1);
/** Counts every saved day, for heroes from before badges. */
export const tallyFrom = (days: Day[]) => days.reduce((t, d) => join(t, tallyOf(d), 1), noTally());

type Needs = Pick<Hero, "progress" | "streak" | "feats" | "boss" | "tally">;
export const countsOf = (h: Needs): Record<Family, number> => ({
  ...(h.tally ?? noTally()),
  streak: h.streak ? streakNow(h.streak).best : 0,
  gates: h.feats?.gates ?? 0,
  bosses: Object.values(h.boss?.trophies ?? {}).reduce((a, n) => a + n, 0),
  level: h.progress.level,
});

export function earnedBadges(h: Needs): Badge[] {
  const counts = countsOf(h);
  return ALL_BADGES.filter((b) => counts[b.family] >= b.at);
}
/** Earned, but not looked at yet. */
export const newBadges = (h: Needs & Pick<Hero, "badges">) => earnedBadges(h).filter((b) => !h.badges?.seen?.includes(b.id));
/** The title worn. Nothing when its badge was undone. */
export const titleOf = (h: Needs & Pick<Hero, "badges">) => (h.badges?.title ? earnedBadges(h).find((b) => b.id === h.badges!.title)?.name : undefined);
/** The next badge of each family, closest to done first. */
export function nextBadges(h: Needs): (Badge & { count: number })[] {
  const counts = countsOf(h);
  return FAMILIES.flatMap((f) => { const b = badgesOf(f).find((x) => counts[f] < x.at); return b ? [{ ...b, count: counts[f] }] : []; }).sort((a, b) => b.count / b.at - a.count / a.at);
}
/** What a badge takes, in words. */
export const howTo = ({ family, at }: Pick<Badge, "family" | "at">) => (family === "level" ? `Reach level ${at}` : `${at.toLocaleString("en-PH")} ${at === 1 ? BADGES[family].one : BADGES[family].many}`);

/** What the owner changed. A text answer says why it can't be done, and null that it is already so. */
export function wearBadge(h: Needs & Pick<Hero, "badges">, change: { title?: string | null; seen?: string[] }): Worn | string | null {
  const earned = earnedBadges(h).map((b) => b.id), old = h.badges ?? {};
  if (change.title && !earned.includes(change.title)) return "You haven't earned that title yet.";
  const title = change.title === undefined ? old.title : change.title ?? undefined;
  // Ones that were undone stay in the list, so earning them again isn't news.
  const seen = [...new Set([...(old.seen ?? []), ...(change.seen ?? []).filter((id) => earned.includes(id))])];
  if (title === old.title && seen.length === (old.seen?.length ?? 0)) return null;
  return { ...(title && { title }), seen };
}
