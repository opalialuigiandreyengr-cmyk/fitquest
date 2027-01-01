import type { Profile } from "./profile";

export const STATS = {
  str: "Strength",
  end: "Endurance",
  agi: "Agility",
  vit: "Vitality",
  wis: "Wisdom",
} as const;
export type Stat = keyof typeof STATS;

export type Progress = {
  level: number;
  /** XP earned inside the current level. */
  xp: number;
  gold: number;
  stats: Record<Stat, number>;
  /** Quests cleared toward the next point of each stat. */
  training?: Partial<Record<Stat, number>>;
};

const RANKS = [
  { rank: "S", from: 75 },
  { rank: "A", from: 50 },
  { rank: "B", from: 35 },
  { rank: "C", from: 20 },
  { rank: "D", from: 10 },
  { rank: "E", from: 1 },
] as const;

export function rankFor(level: number) {
  return RANKS.find((r) => level >= r.from)!.rank;
}

export function nextRank(level: number) {
  return [...RANKS].reverse().find((r) => r.from > level) ?? null;
}

export function xpToNext(level: number): number {
  return 100 + (level - 1) * 50;
}

/** Hours between bedtime and wake time, across midnight. */
export function plannedSleepHours(sleepTime: string, wakeTime: string): number {
  const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  return ((mins(wakeTime) - mins(sleepTime) + 1440) % 1440) / 60;
}

export function startingProgress(p: Profile): Progress {
  const exp = { new: 0, some: 2, regular: 4 }[p.experience];
  const act = { sedentary: 0, light: 1, moderate: 3, high: 4 }[p.activity];
  const sleep = plannedSleepHours(p.sleepTime, p.wakeTime);
  const stats = {
    str: 5 + exp,
    end: 5 + act,
    agi: 5 + Math.floor((exp + act) / 2),
    vit: 5 + (sleep >= 7 && sleep <= 9 ? 3 : 0),
    wis: 5,
  };
  if (p.path === "vanguard") stats.str += 3;
  if (p.path === "ranger") stats.end += 3;
  if (p.path === "sentinel") {
    stats.str += 1;
    stats.end += 1;
    stats.agi += 1;
  }
  return { level: 1, xp: 0, gold: 0, stats };
}
