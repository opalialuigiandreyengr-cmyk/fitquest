import type { Progress } from "./game";
import { applyReward, type Quest, type QuestDay } from "./quests";

export const BOSSES = {
  dragon: { name: "Cinderwyrm", weak: "water", line: "Its fire feeds on dry throats. Water puts it out.", tip: "drinking your water" },
  moth: { name: "Nightveil Queen", weak: "sleep", line: "She drinks the hours you should be asleep. Rest breaks her spell.", tip: "sleeping 7 hours" },
  toad: { name: "King Gulpgut", weak: "protein", line: "He ate his own kingdom. Real food is the one thing he can't stand.", tip: "reaching your protein" },
  tortoise: { name: "Mossback Titan", weak: "steps", line: "It has not been outwalked in a thousand years. Keep moving.", tip: "walking your steps" },
} as const satisfies Record<string, { name: string; weak: Quest["id"]; line: string; tip: string }>;
export type BossId = keyof typeof BOSSES;
export const BOSS_IDS = Object.keys(BOSSES) as BossId[];

export const BOSS_REWARD = { xp: 80, gold: 50 };
const HIT = 10;
/** Health for each day there is to fight. Three quests with the weak spot is 40, so a day off is fine. */
const HP_PER_DAY = 35;
const DAY_MS = 86_400_000;

/** One fight, from Monday to Sunday. Damage is kept per day, so undoing a quest takes back exactly its hit. */
export type BossWeek = { week: string; /** The day it was first met. Later than Monday only for the very first boss. */ from: string; hits: Record<string, number>; claimed?: boolean };
/** The hero's `boss`. */
export type BossLog = {
  now: BossWeek;
  /** Beaten in an earlier week, with the reward not picked up yet. */
  owed?: BossId[];
  trophies?: Partial<Record<BossId, number>>;
  /** Who got away last week. */
  escaped?: BossId;
};

const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
/** The Monday that starts a day's week. */
export const weekOf = (day: string) => iso(Date.parse(day) - ((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7) * DAY_MS);
export const daysOfWeek = (week: string) => Array.from({ length: 7 }, (_, i) => iso(Date.parse(week) + i * DAY_MS));
export const bossOf = (week: string): BossId => BOSS_IDS[Math.round((Date.parse(week) - Date.parse("2026-12-28")) / (7 * DAY_MS) + 4000) % 4];

const daysFrom = (b: BossWeek) => 7 - Math.round((Date.parse(b.from) - Date.parse(b.week)) / DAY_MS);
/** Whether the boss was there from Monday. */
export const isFullWeek = (b: BossWeek) => b.from === b.week;
export const maxHp = (b: BossWeek) => daysFrom(b) * HP_PER_DAY;
export const damageTo = (b: BossWeek) => Object.values(b.hits).reduce((a, n) => a + n, 0);
export const hpLeft = (b: BossWeek) => Math.max(0, maxHp(b) - damageTo(b));
/** A claimed boss stays beaten, whatever is undone later. */
export const isBeaten = (b: BossWeek) => !!b.claimed || !hpLeft(b);

/** What one day's work does: 10 for each quest, twice that for the weak spot, and 10 each for a gate and the easy quest. */
export function damageOn(id: BossId, day: { done: readonly string[]; minimum?: boolean; workout?: unknown }): number {
  return HIT * (day.done.length + (day.done.includes(BOSSES[id].weak) ? 1 : 0) + (day.workout ? 1 : 0) + (day.minimum ? 1 : 0));
}

/** The fight as it stands on `day`. A new week brings a new boss. */
export function bossOn(saved: BossLog | undefined, day: string): BossLog {
  const week = weekOf(day);
  if (!saved) return { now: { week, from: day, hits: {} } };
  if (saved.now.week >= week) return saved;
  const { escaped: _, ...rest } = saved;
  const old = saved.now, id = bossOf(old.week);
  return {
    ...rest,
    now: { week, from: week, hits: {} },
    ...(isBeaten(old) ? !old.claimed && { owed: [...(saved.owed ?? []), id] } : week === iso(Date.parse(old.week) + 7 * DAY_MS) && { escaped: id }),
  };
}

/** The fight after a change to a day. */
export function hitBoss(saved: BossLog | undefined, day: string, after: QuestDay): BossLog {
  const log = bossOn(saved, day);
  // A late entry from a week that is over. Its boss is gone.
  if (log.now.week !== weekOf(day)) return log;
  return { ...log, now: { ...log.now, hits: { ...log.now.hits, [day]: damageOn(bossOf(log.now.week), after) } } };
}

/** The bosses whose reward is waiting, oldest first. */
export const waiting = (log: BossLog): BossId[] => [...(log.owed ?? []), ...(isBeaten(log.now) && !log.now.claimed ? [bossOf(log.now.week)] : [])];

/** Pays for the oldest beaten boss. Null when none is waiting, so asking twice never pays twice. */
export function claimBoss(progress: Progress, log: BossLog): { progress: Progress; boss: BossLog } | null {
  const [id] = waiting(log);
  if (!id) return null;
  const { owed = [], ...rest } = log;
  return {
    progress: applyReward(progress, BOSS_REWARD, 1),
    boss: {
      ...rest,
      ...(owed.length > 1 && { owed: owed.slice(1) }),
      now: owed.length ? log.now : { ...log.now, claimed: true },
      trophies: { ...log.trophies, [id]: (log.trophies?.[id] ?? 0) + 1 },
    },
  };
}
