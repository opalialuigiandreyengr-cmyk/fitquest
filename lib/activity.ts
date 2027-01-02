import { z } from "zod";
import type { IconName } from "@/components/icons";
import type { Progress } from "./game";
import type { Hero } from "./hero";
import { applyReward, crossTarget, type QuestDay } from "./quests";

/**
 * Exercise outside the quests. `gps` ones can be recorded, `steps` is how many a kilometre takes, and `fast` is the most
 * km an hour anyone could mean, which catches typing mistakes and bad GPS.
 */
type Kind = { label: string; icon: IconName; distance?: boolean; gps?: boolean; steps?: number; fast?: number; sets?: boolean };
export const ACTIVITIES = {
  walk: { label: "Walk", icon: "steps", distance: true, gps: true, steps: 1350, fast: 11 },
  run: { label: "Run", icon: "run", distance: true, gps: true, steps: 1000, fast: 30 },
  hike: { label: "Hike", icon: "hike", distance: true, gps: true, steps: 1450, fast: 14 },
  bike: { label: "Bike ride", icon: "bike", distance: true, gps: true, fast: 75 },
  swim: { label: "Swim", icon: "swim", distance: true, fast: 9 },
  strength: { label: "Strength", icon: "train", sets: true },
  dance: { label: "Dance", icon: "dance" },
  basketball: { label: "Basketball", icon: "ball" },
  volleyball: { label: "Volleyball", icon: "volley" },
  badminton: { label: "Badminton", icon: "racket" },
  yoga: { label: "Yoga", icon: "recover" },
  other: { label: "Other", icon: "end" },
} as const satisfies Record<string, Kind>;
export type ActivityType = keyof typeof ACTIVITIES;
export const ACTIVITY_TYPES = Object.keys(ACTIVITIES) as ActivityType[];
export const kindOf = (type: ActivityType): Kind => ACTIVITIES[type];
export const GPS_TYPES = ACTIVITY_TYPES.filter((t) => kindOf(t).gps);

export const LIMITS = { minutes: 720, km: 300, perDay: 12, sets: 15, note: 60, route: 12_000 };

const km = z.number().min(0.01).max(LIMITS.km).transform((n) => Math.round(n * 100) / 100);
export const activitySchema = z
  .object({
    id: z.uuid(),
    type: z.enum(ACTIVITY_TYPES as [ActivityType, ...ActivityType[]]),
    minutes: z.int().min(1).max(LIMITS.minutes),
    km: km.optional(),
    note: z.string().trim().max(LIMITS.note).optional(),
    /** Strength moves: how many sets of how many, and with what weight. */
    sets: z.array(z.object({ name: z.string().trim().min(1).max(40), sets: z.int().min(1).max(20), reps: z.int().min(1).max(500), kg: z.number().positive().max(500).optional() })).min(1).max(LIMITS.sets).optional(),
    /** Only for recorded ones: when it began, the seconds without pauses, each full km in seconds, the fastest 1 and 5 km, and the line on the map. */
    gps: z
      .object({
        start: z.int().positive(),
        secs: z.int().min(1).max(LIMITS.minutes * 60),
        splits: z.array(z.int().min(1).max(36_000)).max(LIMITS.km),
        best1: z.int().positive().optional(), best5: z.int().positive().optional(),
        route: z.string().max(LIMITS.route).regex(/^[?-~]*$/).optional(),
      })
      .optional(),
  })
  .refine((a) => a.km === undefined || !!kindOf(a.type).distance)
  .refine((a) => !a.sets || !!kindOf(a.type).sets)
  .refine((a) => !a.gps || (!!kindOf(a.type).gps && a.km !== undefined))
  .refine((a) => !tooFast(a), "too fast");
export type Activity = z.infer<typeof activitySchema>;

/** A distance nobody covers in that time. */
export function tooFast(a: { type: ActivityType; minutes: number; km?: number; gps?: { secs: number } }): boolean {
  const { fast } = kindOf(a.type), hours = a.gps ? a.gps.secs / 3600 : a.minutes / 60;
  // Minutes are rounded, so half of one is allowed for.
  return !!a.km && !!fast && a.km / (hours + 0.5 / 60) > fast;
}

/** Paid once a day, for the first exercise of at least this long. Never for more, farther or faster. */
export const MOVE_REWARD = { xp: 20, gold: 5, stat: "end" as const, minutes: 10 };
export const minutesOf = (acts: readonly Activity[] | undefined) => (acts ?? []).reduce((n, a) => n + a.minutes, 0);
/** Steps a day's walks and runs must have taken, as a guess from their distance. */
export const stepsOf = (acts: readonly Activity[] | undefined) => Math.round((acts ?? []).reduce((n, a) => n + (a.km ?? 0) * (kindOf(a.type).steps ?? 0), 0));
const earns = (acts: readonly Activity[]) => acts.some((a) => a.minutes >= MOVE_REWARD.minutes);

function change(progress: Progress, day: QuestDay, acts: Activity[], stepGoal: number) {
  const before = day.acts ?? [];
  const { acts: _, active: __, ...rest } = day;
  // `active` lets the history ask for only the days with exercise.
  const next: QuestDay = acts.length ? { ...rest, acts, active: minutesOf(acts) } : rest;
  const result = crossTarget(progress, next, "steps", stepGoal, stepsOf(before), stepsOf(acts));
  if (earns(before) === earns(acts)) return result;
  return { ...result, progress: applyReward(result.progress, MOVE_REWARD, earns(acts) ? 1 : -1) };
}
/** Adds an exercise. Null when it is already there. */
export const addActivity = (progress: Progress, day: QuestDay, a: Activity, stepGoal: number) =>
  day.acts?.some((x) => x.id === a.id) ? null : change(progress, day, [...(day.acts ?? []), a], stepGoal);
export const removeActivity = (progress: Progress, day: QuestDay, id: string, stepGoal: number) =>
  day.acts?.some((x) => x.id === id) ? change(progress, day, day.acts.filter((x) => x.id !== id), stepGoal) : null;
export const stepGoalOf = (hero: Pick<Hero, "targets">) => hero.targets.steps;

// In words

const two = (n: number) => String(n).padStart(2, "0");
/** Seconds as a clock, like "5:32" or "1:05:32". */
export function clock(secs: number): string {
  const s = Math.max(0, Math.round(secs)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
  return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`;
}
export const kmText = (n: number) => `${n.toLocaleString("en-PH", { maximumFractionDigits: 2 })} km`;
/** How fast, as people say it: minutes a km on foot, km an hour on a bike. */
export function speedText(type: ActivityType, meters: number, secs: number): string {
  if (meters < 20 || secs < 1) return "–";
  if (type === "bike") return `${((meters / secs) * 3.6).toFixed(1)} km/h`;
  const pace = secs / (meters / 1000);
  return pace > 3599 ? "–" : `${clock(pace)} /km`;
}
export const nameOf = (a: Activity) => (a.type === "other" && a.note) || ACTIVITIES[a.type].label;
export const setText = (s: NonNullable<Activity["sets"]>[number]) => `${s.sets} × ${s.reps}${s.kg ? ` at ${s.kg} kg` : ""}`;
/** One line under the name. */
export function summaryOf(a: Activity): string {
  const secs = a.gps?.secs ?? a.minutes * 60;
  return [
    a.km && kmText(a.km), a.gps ? clock(a.gps.secs) : `${a.minutes} min`, a.km && a.type !== "swim" && speedText(a.type, a.km * 1000, secs),
    a.sets && `${a.sets.length} ${a.sets.length === 1 ? "move" : "moves"}`,
  ].filter(Boolean).join(", ");
}

// History

export type PastActivity = { day: string; act: Activity };
/** Newest first. */
export const pastActs = (days: Record<string, QuestDay>): PastActivity[] =>
  Object.entries(days).sort(([a], [b]) => b.localeCompare(a)).flatMap(([day, d]) => [...(d.acts ?? [])].reverse().map((act) => ({ day, act })));

export type MoveRecord = { label: string; value: string; day: string; id: string };
/** The best of each kind that goes places. Speed is left out for anyone who was told to take it easy. */
export function recordsOf(past: PastActivity[], gentle: boolean): { type: ActivityType; count: number; km: number; best: MoveRecord[] }[] {
  return ACTIVITY_TYPES.filter((t) => kindOf(t).distance).flatMap((type) => {
    const all = past.filter((p) => p.act.type === type && p.act.km);
    if (!all.length) return [];
    // The earliest one keeps a tie.
    const top = (label: string, score: (a: Activity) => number | undefined, show: (n: number) => string): MoveRecord[] => {
      const best = all.reduceRight<{ p: PastActivity; n: number } | null>((b, p) => { const n = score(p.act); return n !== undefined && (!b || n > b.n) ? { p, n } : b; }, null);
      return best ? [{ label, value: show(best.n), day: best.p.day, id: best.p.act.id }] : [];
    };
    const quick = !gentle && (type === "run" || type === "walk");
    return [{
      type, count: all.length, km: Math.round(all.reduce((n, p) => n + p.act.km!, 0) * 100) / 100,
      best: [
        ...top("Farthest", (a) => a.km, kmText),
        ...(quick ? top("Fastest km", (a) => a.gps?.best1 && -a.gps.best1, (n) => clock(-n)) : []),
        ...(quick ? top("Fastest 5 km", (a) => a.gps?.best5 && -a.gps.best5, (n) => clock(-n)) : []),
      ],
    }];
  });
}
