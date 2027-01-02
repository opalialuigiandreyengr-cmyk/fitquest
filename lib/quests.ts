import type { Activity } from "./activity";
import { xpToNext, type Progress, type Stat } from "./game";
import type { Hero } from "./hero";
import type { Meal } from "./meals";
import type { Mood } from "./mood";
import type { Profile } from "./profile";
import type { Sleep } from "./sleep";
import type { Drink } from "./water";
import type { Workout } from "./workout";

export type Quest = {
  id: "train" | "recover" | "steps" | "water" | "protein" | "sleep";
  title: string;
  hint: string;
  stat: Stat;
  xp: number;
  gold: number;
  /** The number to reach, for quests that a tracker can clear. */
  goal?: number;
};

/** The document at users/{uid}/days/{YYYY-MM-DD}. `minimum` is the easy quest in lib/streak.ts. Quests are fixed once the first one is cleared. */
export type QuestDay = { quests: Quest[]; done: string[]; minimum?: boolean; workout?: Workout; drinks?: Drink[]; meals?: Meal[]; /** Last night, kept with the day of waking up. */ sleep?: Sleep; mood?: Mood; /** Exercise outside the quests, and its minutes together. */ acts?: Activity[]; active?: number; /** Chose to rest on a training day. Its training quest is the stretching one now. */ rest?: boolean };

export const CLEAR_BONUS = { xp: 20, gold: 10 };
/** Clearing this many quests of one stat raises that stat by 1. */
export const QUESTS_PER_STAT = 5;

const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;
const number = new Intl.NumberFormat("en-PH");

const TRAINING: Record<Profile["path"], { title: string; hint: string; stat: Stat }> = {
  vanguard: { title: "Strength training", hint: "Squats, pushes and pulls.", stat: "str" },
  ranger: { title: "Endurance training", hint: "Brisk walk, jog, bike or dance.", stat: "end" },
  sentinel: { title: "Full-body training", hint: "Mix strength moves with cardio.", stat: "str" },
};

const STRETCH: Quest = { id: "recover", title: "Stretch for 10 minutes", hint: "Rest day. Keep it slow and easy.", stat: "agi", xp: 20, gold: 5 };

export function questsFor({ profile: p, targets: t }: Pick<Hero, "profile" | "targets">, day: string): Quest[] {
  const weekday = WEEKDAYS[new Date(`${day}T00:00:00Z`).getUTCDay()];
  const training = TRAINING[p.path];
  const gentle = p.healthFlags.length > 0;

  const movement: Quest = p.trainingDays.includes(weekday)
    ? {
        id: "train",
        title: `${gentle ? "Gentle movement" : training.title}, ${p.sessionMinutes} min`,
        hint: gentle
          ? "Easy pace, using only moves your doctor is happy with."
          : `${training.hint} Skip anything that hurts.`,
        stat: training.stat,
        xp: 40,
        gold: 10,
      }
    : STRETCH;

  return [
    movement,
    { id: "steps", title: `Walk ${number.format(t.steps)} steps`, hint: "Short walks count too.", stat: "end", xp: 25, gold: 5 },
    { id: "protein", title: `Eat ${t.proteinG} g of protein`, hint: "Log your meals in the Log tab and this clears itself.", stat: "str", xp: 20, gold: 5, goal: t.proteinG },
    { id: "water", title: `Drink ${t.waterMl / 1000} L of water`, hint: "Add it in the Log tab and this clears itself.", stat: "vit", xp: 15, gold: 5, goal: t.waterMl },
    { id: "sleep", title: "Sleep 7 hours or more", hint: "Log it in the Log tab and this clears itself.", stat: "wis", xp: 20, gold: 5 },
  ];
}

/** Swaps today's training for stretching, or back. Null when nothing would change, also once either is done. */
export function setRest(hero: Pick<Hero, "profile" | "targets">, date: string, day: QuestDay, rest: boolean): QuestDay | null {
  const { rest: now, ...plain } = day, from = rest ? "train" : "recover";
  if (!!now === rest || !canSwap(day) || !day.quests.some((q) => q.id === from)) return null;
  const to = rest ? STRETCH : questsFor(hero, date)[0];
  return { ...plain, quests: day.quests.map((q) => (q.id === from ? to : q)), ...(rest && { rest }) };
}
/** False once today's training or stretching is done. Undoing it opens the choice again. */
export const canSwap = (day: QuestDay) => !day.workout && !day.done.some((id) => id === "train" || id === "recover");

type Reward = { xp: number; gold: number; stat?: Stat };

/**
 * Adds a reward, or with sign -1 takes the same reward back exactly. Gold can go below zero when it was
 * already spent, otherwise undoing and redoing a quest would make free gold.
 */
export function applyReward(progress: Progress, reward: Reward, sign: 1 | -1): Progress {
  let { level } = progress;
  let xp = progress.xp + sign * reward.xp;
  while (xp >= xpToNext(level)) xp -= xpToNext(level++);
  while (xp < 0 && level > 1) xp += xpToNext(--level);

  const stats = { ...progress.stats };
  const training = { ...progress.training };
  if (reward.stat) {
    const count = (training[reward.stat] ?? 0) + sign;
    if (count >= QUESTS_PER_STAT) stats[reward.stat]++;
    if (count < 0) stats[reward.stat]--;
    training[reward.stat] = (count + QUESTS_PER_STAT) % QUESTS_PER_STAT;
  }
  return { level, xp: Math.max(0, xp), gold: progress.gold + sign * reward.gold, stats, training };
}

/** Marks a quest cleared or not. Returns null when nothing would change. */
export function setQuest(progress: Progress, day: QuestDay, id: string, done: boolean) {
  const quest = day.quests.find((q) => q.id === id);
  if (!quest || day.done.includes(id) === done) return null;

  const sign = done ? 1 : -1;
  const next: QuestDay = { ...day, done: done ? [...day.done, id] : day.done.filter((d) => d !== id) };
  const isFull = (d: QuestDay) => d.done.length === d.quests.length;

  let result = applyReward(progress, quest, sign);
  if (isFull(next) !== isFull(day)) result = applyReward(result, CLEAR_BONUS, sign);
  return { progress: result, day: next };
}

/**
 * Saves a tracker's change, clearing or un-clearing its quest when the total crosses the target.
 * Only crossing changes the quest, so one ticked by hand stays ticked.
 */
export function crossTarget(
  progress: Progress, next: QuestDay, id: Quest["id"], goal: number, before: number, after: number,
): { progress: Progress; day: QuestDay } {
  const done = after >= goal ? true : before >= goal ? false : null;
  return (done !== null && setQuest(progress, next, id, done)) || { progress, day: next };
}
