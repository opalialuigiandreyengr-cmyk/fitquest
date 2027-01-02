import { z } from "zod";
import { activitySchema, LIMITS, minutesOf } from "./activity";
import { ALL_BADGES, badgeById, noTally } from "./badges";
import { BOSS_IDS } from "./boss";
import { CHAT_SPACE, savedChatSchema, type ChatMessage } from "./chats";
import { today } from "./date";
import { FAST_IDS, fastingBlock, MAX_FAST, type Fasting } from "./fasting";
import { foodSchema, MAX_FAVORITES, MAX_OWN_FOODS } from "./foods";
import { STATS, xpToNext, type Stat } from "./game";
import type { Hero } from "./hero";
import { lookSchema } from "./look";
import { MAX_MEASURED, sizesSchema } from "./measure";
import { MAX_MEALS } from "./meals";
import { NOTE_MAX } from "./mood";
import { EXPERIENCE, minHealthyWeight, profileSchema, type Profile } from "./profile";
import type { QuestDay } from "./quests";
import { AURAS, BLADES, MAX_TREATS, OUTFITS, treatSchema } from "./shop";
import { SLEEP_LIMITS } from "./sleep";
import { CHAPTERS } from "./story";
import { MAX_SHIELDS } from "./streak";
import { computeTargets } from "./targets";
import { DAILY_LIMIT_ML, totalMl } from "./water";
import { roundKg, WEIGHT_LIMITS, type WeighIn } from "./weight";
import { FEELS, KG_LIMITS, MOVES } from "./workout";

/**
 * Reads a full copy made by lib/export.ts. A file can hold anything, so every field is checked here, on the phone
 * for the preview and again on the server before saving. Targets are never taken from it: they are worked out anew,
 * which keeps the safety limits.
 */

/** Browsers can't read bigger ones comfortably, and no real copy comes close. */
export const MAX_COPY = 20_000_000;
export type SavedChat = { id: string; at: number; messages: ChatMessage[] };
export type Copy = { savedOn: string; hero: Hero; days: Record<string, QuestDay>; weights: WeighIn[]; chats: SavedChat[]; /** Entries that weren't right and are left out. */ skipped: number };

const date = z.iso.date();
const whole = (max: number, min = 0) => z.int().min(min).max(max);
const id = z.string().min(1).max(64);
const stat = z.enum(Object.keys(STATS) as [Stat, ...Stat[]]);
const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const keysOf = <T extends object>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];

/** Keeps the entries that are right, up to a limit. The newest are at the end unless told otherwise. */
function list<T>(schema: z.ZodType<T>, value: unknown, max: number, newestFirst = false): T[] {
  const good = (Array.isArray(value) ? value : []).flatMap((v) => { const r = schema.safeParse(v); return r.success ? [r.data] : []; });
  return newestFirst ? good.slice(0, max) : good.slice(-max);
}
/** The same for named entries, leaving out names this version doesn't know. */
function named<K extends string, T>(names: readonly K[], schema: z.ZodType<T>, value: unknown): Partial<Record<K, T>> {
  const all = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  return Object.fromEntries(names.flatMap((n) => { const r = Object.hasOwn(all, n) ? schema.safeParse(all[n]) : null; return r?.success ? [[n, r.data]] : []; })) as Partial<Record<K, T>>;
}

const questSchema = z.object({
  id: z.enum(["train", "recover", "steps", "water", "protein", "sleep"]), title: z.string().max(120), hint: z.string().max(300), stat,
  xp: whole(100), gold: whole(50), goal: whole(20_000).optional(),
});
const moveSchema = z.object({ id: z.enum(keysOf(MOVES)), sets: z.array(whole(600, 1)).min(1).max(10), kg: z.array(z.number().min(0).max(KG_LIMITS.max)).optional(), aim: z.object({ sets: whole(10, 1), amount: whole(600, 1) }).optional() }).refine((m) => !m.kg || m.kg.length === m.sets.length);
const daySchema = z.object({
  quests: z.array(questSchema).max(8),
  done: z.array(z.string().max(20)).max(8),
  minimum: z.boolean().optional(),
  rest: z.boolean().optional(),
  workout: z.object({ minutes: whole(300), feel: z.enum(keysOf(FEELS)).optional(), moves: z.array(moveSchema).min(1).max(12) }).optional(),
  drinks: z.array(z.object({ id, ml: whole(3000, 1) })).max(200).refine((d) => totalMl(d) <= DAILY_LIMIT_ML).optional(),
  meals: z.array(z.object({ id, foodId: id, name: z.string().max(80), portion: z.string().max(100), qty: z.number().positive().max(50), kcal: z.number().min(0).max(50_000), proteinG: z.number().min(0).max(5000) })).max(MAX_MEALS).optional(),
  sleep: z.object({ bed: clock, wake: clock, minutes: whole(SLEEP_LIMITS.max) }).optional(),
  acts: z.array(activitySchema).max(LIMITS.perDay).optional(),
  mood: z.object({ level: whole(5, 1), note: z.string().max(NOTE_MAX).optional() }).optional(),
});

export function cleanDays(value: unknown, now: string): Record<string, QuestDay> {
  return Object.fromEntries(Object.entries((value ?? {}) as object).flatMap(([day, d]) => {
    const parsed = date.safeParse(day).success && day <= now ? daySchema.safeParse(d) : null;
    if (!parsed?.success) return [];
    const { acts } = parsed.data;
    return [[day, { ...parsed.data, ...(acts && { active: minutesOf(acts) }) } as QuestDay]];
  }));
}

const weightSchema = z.object({ day: date, kg: z.number().min(WEIGHT_LIMITS.min).max(WEIGHT_LIMITS.max).transform(roundKg) });
export const cleanWeights = (value: unknown, now: string): WeighIn[] =>
  [...new Map(list(weightSchema, value, 20_000).filter((w) => w.day <= now).map((w) => [w.day, w])).values()];

const chatSchema = z.object({ id: z.uuid(), at: whole(8e15), messages: savedChatSchema.shape.messages });
export const cleanChats = (value: unknown): SavedChat[] => list(chatSchema, value, CHAT_SPACE.chats, true) as SavedChat[];

/** The profile, held to the same safety rules as the form. Null when it can't be used. */
function cleanProfile(value: unknown): Profile | null {
  const first = profileSchema.safeParse(value);
  if (first.success) return first.data;
  // Weigh-ins can move a weight past its goal, which the form wouldn't accept as new. Then the goal follows the weights.
  const p = (value ?? {}) as Partial<Profile>;
  const safe = profileSchema.safeParse({ ...p, goal: undefined, goalWeightKg: Math.max(Number(p.goalWeightKg), minHealthyWeight(Number(p.heightCm))) });
  return safe.success ? safe.data : null;
}

const progressSchema = z.object({
  level: whole(1000, 1), xp: whole(1_000_000), gold: whole(10_000_000, -1_000_000),
  stats: z.object(Object.fromEntries(Object.keys(STATS).map((s) => [s, whole(100_000)])) as Record<Stat, z.ZodInt>),
}).transform((p) => ({ ...p, xp: Math.min(p.xp, xpToNext(p.level) - 1) }));
const streakSchema = z.object({ day: date, counted: z.boolean(), count: whole(40_000), best: whole(40_000), shields: whole(MAX_SHIELDS), used: whole(MAX_SHIELDS), lost: whole(40_000) });
const boss = z.enum(BOSS_IDS);
const bossSchema = z.object({
  now: z.object({ week: date, from: date, hits: z.record(date, whole(200)), claimed: z.boolean().optional() }),
  owed: z.array(boss).max(60).optional(), trophies: z.partialRecord(boss, whole(5000)).optional(), escaped: boss.optional(),
});
const tallySchema = z.object(Object.fromEntries(Object.keys(noTally()).map((k) => [k, whole(200_000)])) as Record<keyof ReturnType<typeof noTally>, z.ZodInt>);
const badge = z.string().refine((b) => !!badgeById(b));
const kg = z.number().positive().max(KG_LIMITS.max), fast = { start: whole(8e15), hours: z.union(FAST_IDS.map((h) => z.literal(h))) };
const receiptSchema = z.object({ id: z.uuid(), name: z.string().max(60), price: whole(9999), day: date, treat: z.boolean().optional() });

/** The hero, without reminders, which belong to the phones that get them. Null when the profile or level can't be used. */
export function cleanHero(value: unknown, now: number): Hero | null {
  const h = (value ?? {}) as Record<string, any>, day = today(new Date(now));
  const profile = cleanProfile(h.profile), progress = progressSchema.safeParse(h.progress);
  if (!profile || !progress.success) return null;
  const weight = z.number().min(WEIGHT_LIMITS.min).max(WEIGHT_LIMITS.max);
  const started = date.safeParse(h.startedOn), streak = streakSchema.safeParse(h.streak), log = bossSchema.safeParse(h.boss);
  const from = weight.safeParse(h.goalFromKg), tally = tallySchema.safeParse(h.tally), title = badge.safeParse(h.badges?.title);

  const feats = h.feats && z.object({ gates: whole(100_000), minutes: whole(10_000_000) }).safeParse(h.feats);
  const load = named(keysOf(MOVES), kg, h.feats?.load);
  const next = named(keysOf(MOVES), z.object({ amount: whole(600, 1), day: date, level: z.enum(keysOf(EXPERIENCE)), row: whole(9, -9), was: whole(600, 1).optional() }), h.feats?.next);
  const owned = (kind: string, all: object) => [...new Set(list(z.enum(keysOf(all) as unknown as [string, ...string[]]), h.shop?.[kind], 50))];
  const gear = { auras: owned("auras", AURAS), blades: owned("blades", BLADES), outfits: owned("outfits", OUTFITS) };
  const shop = h.shop && {
    ...Object.fromEntries(Object.entries(gear).filter(([kind]) => h.shop[kind])),
    ...(h.shop.treats && { treats: list(treatSchema.extend({ id: z.uuid() }), h.shop.treats, MAX_TREATS) }),
    ...(h.shop.receipts && { receipts: list(receiptSchema, h.shop.receipts, 30, true) }),
  };
  const wears = (spot: string, has: string[]) => (has.includes(h.shop?.[spot]) ? { [spot]: h.shop[spot] } : {});
  const running = z.object(fast).safeParse(h.fasting?.now);
  const fasting = h.fasting && {
    // One that should be over by now would only be confusing.
    ...(running.success && running.data.start <= now && now - running.data.start < MAX_FAST && !fastingBlock(profile) && { now: running.data }),
    ...(h.fasting.past && { past: list(z.object({ ...fast, end: whole(8e15) }).refine((f) => f.end > f.start && f.end <= now && f.end - f.start <= MAX_FAST), h.fasting.past, 120) }),
  };
  const look = lookSchema.safeParse(h.look);
  const measured = list(z.object({ day: date }).and(sizesSchema), h.measured, MAX_MEASURED).filter((m) => m.day <= day);

  const hero = {
    profile, progress: { ...progress.data, ...(h.progress.training && { training: named(keysOf(STATS), whole(4), h.progress.training) }) },
    targets: computeTargets(profile, day),
    startWeightKg: weight.safeParse(h.startWeightKg).data ?? profile.weightKg,
    startedOn: started.success && started.data <= day ? started.data : day,
    ...(from.success && { goalFromKg: from.data }),
    ...(streak.success && streak.data.day <= day && { streak: streak.data }),
    ...(log.success && log.data.now.week <= day && log.data.now.from <= day && { boss: log.data }),
    ...(h.foods && { foods: list(foodSchema, h.foods, MAX_OWN_FOODS, true) }),
    ...(h.favoriteFoods && { favoriteFoods: list(z.string().max(40), h.favoriteFoods, MAX_FAVORITES) }),
    ...(h.recentFoods && { recentFoods: list(z.object({ id: z.string().max(40), qty: z.number().positive().max(50) }), h.recentFoods, 30, true) }),
    // Left out when it isn't right. The next workout then counts them again from the days.
    ...(feats?.success && { feats: { ...feats.data, best: named(keysOf(MOVES), z.object({ amount: whole(600, 1), day: date, kg: kg.optional() }), h.feats.best), ...(Object.keys(load).length && { load }), ...(Object.keys(next).length && { next }) } }),
    // The same goes for these counts. A title only shows while its badge is earned.
    ...(tally.success && { tally: tally.data }),
    ...(h.badges && { badges: { ...(title.success && { title: title.data }), ...(h.badges.seen && { seen: [...new Set(list(badge, h.badges.seen, ALL_BADGES.length))] }) } }),
    ...(h.story && { story: { read: whole(CHAPTERS.length).safeParse(h.story.read).data ?? 0 } }),
    ...(h.look && look.success && { look: look.data }),
    ...(measured.length && { measured }),
    ...(fasting && { fasting: fasting as Fasting }),
    ...(shop && { shop: { ...shop, ...wears("wearing", gear.auras), ...wears("blade", gear.blades), ...wears("outfit", gear.outfits) } }),
  };
  // The database refuses fields that are there but empty.
  return JSON.parse(JSON.stringify(hero));
}

const size = (v: unknown) => (Array.isArray(v) ? v.length : v && typeof v === "object" ? Object.keys(v).length : 0);

/** Reads the file's text. A text answer says why it can't be used. */
export function readCopy(text: string, now: number, newId: () => string): Copy | string {
  let file: Record<string, any> | null = null;
  try {
    file = JSON.parse(text);
  } catch {}
  if (file?.app !== "FitQuest" || !file.hero) return "That isn't a full copy from FitQuest. Choose the file whose name starts with fitquest-full. The spreadsheet can't be loaded.";
  if (file.version !== 1) return "That copy comes from a newer FitQuest. Update the app in Settings, then try again.";
  const hero = cleanHero(file.hero, now), day = today(new Date(now));
  if (!hero) return "That copy is damaged, so it can't be loaded. Nothing was changed. Try another copy.";
  const days = cleanDays(file.days, day), weights = cleanWeights(file.weights, day);
  const given = Array.isArray(file.chats) ? file.chats : [];
  const chats = cleanChats(given.map((c) => ({ ...c, id: newId() })));
  const lost = [[file.days, days], [file.weights, weights], [given, chats], [file.hero.measured, hero.measured], [file.hero.foods, hero.foods]] as const;
  return { savedOn: date.safeParse(file.savedOn).data ?? day, hero, days, weights, chats, skipped: lost.reduce((n, [all, good]) => n + size(all) - size(good), 0) };
}

/** Splits days into parts that are small enough to send. */
export function partsOf(days: Record<string, QuestDay>, most = 150, bytes = 1_000_000): Record<string, QuestDay>[] {
  const parts: Record<string, QuestDay>[] = [];
  let used = Infinity, count = 0;
  for (const [day, d] of Object.entries(days)) {
    const length = JSON.stringify(d).length * 2;
    if (count >= most || used + length > bytes) { parts.push({}); used = 0; count = 0; }
    parts.at(-1)![day] = d;
    used += length;
    count++;
  }
  return parts;
}
