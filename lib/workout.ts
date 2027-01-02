import type { Progress, Stat } from "./game";
import type { Profile } from "./profile";
import { trainingStyle } from "./body";
import type { Targets } from "./targets";
import { applyReward, setQuest, type QuestDay } from "./quests";

export type Strain = "knee" | "back" | "shoulder" | "wrist" | "ankle" | "hip";
type Slot = "legs" | "push" | "pull" | "hinge" | "core" | "cardio" | "stretch";
type Gear = "dumbbells" | "bands" | "pullup" | "cardio";

export type Move = {
  name: string;
  slot: Slot;
  how: string[];
  /** Counted in repetitions, or held for seconds. */
  unit: "reps" | "secs";
  /** A starting amount for each experience level. Null means not for that level. */
  amount: { new: number | null; some: number; regular: number };
  /** Body parts it loads, so it is left out when one of them is hurt. */
  strains: Strain[];
  gear?: Gear;
  /** Uses dumbbells whose weight can be saved: one in total, or one in each hand. */
  load?: "one" | "each";
  /** Easy enough to offer with a health condition. */
  gentle?: boolean;
  /** Say so when the amount is for each side. */
  eachSide?: boolean;
  /** Opens a move that is too much at first, once another is done with this many. */
  opens?: { after: string; at: number; start: number };
};

const reps = (beginner: number | null, some: number, regular: number) => ({ unit: "reps" as const, amount: { new: beginner, some, regular } });
const secs = (beginner: number | null, some: number, regular: number) => ({ unit: "secs" as const, amount: { new: beginner, some, regular } });

export const MOVES = {
  sitstand: { name: "Sit to stand", slot: "legs", gentle: true, strains: ["knee"], ...reps(8, 12, 15), how: ["Sit near the front of a sturdy chair, feet flat.", "Lean forward a little and stand up.", "Sit back down slowly."] },
  squat: { name: "Squat", slot: "legs", strains: ["knee", "hip"], ...reps(8, 12, 15), how: ["Feet shoulder-width apart.", "Push your hips back and bend your knees.", "Keep your heels down, then stand tall."] },
  goblet: { name: "Goblet squat", slot: "legs", gear: "dumbbells", load: "one", strains: ["knee", "hip", "back", "wrist"], ...reps(8, 10, 12), how: ["Hold one dumbbell at your chest.", "Sit down between your knees.", "Push through your heels to stand."] },
  lunge: { name: "Reverse lunge", slot: "legs", opens: { after: "squat", at: 12, start: 5 }, eachSide: true, strains: ["knee", "hip", "ankle"], ...reps(null, 8, 10), how: ["Step one foot back.", "Lower until both knees are bent.", "Push off the front foot to stand. Switch sides."] },
  calf: { name: "Calf raise", slot: "legs", gentle: true, strains: ["ankle"], ...reps(10, 15, 20), how: ["Stand near a wall for balance.", "Rise onto your toes.", "Lower your heels slowly."] },

  wallpush: { name: "Wall push-up", slot: "push", gentle: true, strains: ["shoulder", "wrist"], ...reps(8, 12, 15), how: ["Hands on a wall at chest height.", "Bend your elbows to bring your chest closer.", "Push back until your arms are straight."] },
  kneepush: { name: "Knee push-up", slot: "push", strains: ["shoulder", "wrist", "knee"], ...reps(6, 10, 15), how: ["Hands under your shoulders, knees on the floor.", "Keep a straight line from head to knees.", "Lower your chest, then push up."] },
  pushup: { name: "Push-up", slot: "push", opens: { after: "kneepush", at: 12, start: 5 }, strains: ["shoulder", "wrist", "back"], ...reps(null, 8, 12), how: ["Hands under your shoulders, body straight.", "Lower your chest toward the floor.", "Push up without letting your hips drop."] },
  press: { name: "Dumbbell press", slot: "push", gear: "dumbbells", load: "each", strains: ["shoulder", "wrist", "back"], ...reps(8, 10, 12), how: ["Hold the dumbbells at your shoulders.", "Press them overhead without leaning back.", "Lower them slowly."] },

  bagrow: { name: "Backpack row", slot: "pull", strains: ["back", "wrist"], ...reps(8, 12, 15), how: ["Put a few books in a bag.", "Lean forward from your hips, back flat.", "Pull the bag to your ribs, then lower it."] },
  dbrow: { name: "Dumbbell row", slot: "pull", gear: "dumbbells", load: "each", strains: ["back", "wrist"], ...reps(8, 10, 12), how: ["Lean forward from your hips, back flat.", "Pull the dumbbells toward your ribs.", "Lower them slowly."] },
  bandrow: { name: "Band row", slot: "pull", gear: "bands", gentle: true, strains: ["shoulder", "wrist"], ...reps(10, 12, 15), how: ["Loop the band around something that can't move.", "Pull your elbows back.", "Let the band return slowly."] },
  pullup: { name: "Pull-up", slot: "pull", gear: "pullup", strains: ["shoulder", "wrist"], ...reps(null, 3, 6), how: ["Hang from the bar with straight arms.", "Pull until your chin passes the bar.", "Lower yourself slowly."] },

  bridge: { name: "Glute bridge", slot: "hinge", strains: ["hip"], ...reps(10, 15, 20), how: ["Lie on your back, knees bent, feet flat.", "Squeeze and lift your hips.", "Pause, then lower slowly."] },
  rdl: { name: "Dumbbell deadlift", slot: "hinge", gear: "dumbbells", load: "each", strains: ["back", "hip", "wrist"], ...reps(8, 10, 12), how: ["Hold the dumbbells in front of your legs.", "Push your hips back, back flat, knees soft.", "Stand tall by squeezing your hips."] },

  deadbug: { name: "Dead bug", slot: "core", eachSide: true, strains: ["hip"], ...reps(5, 8, 10), how: ["Lie on your back, arms and knees up.", "Lower one arm and the opposite leg.", "Keep your lower back on the floor. Switch sides."] },
  birddog: { name: "Bird dog", slot: "core", eachSide: true, strains: ["knee", "wrist", "shoulder"], ...reps(5, 8, 10), how: ["Start on your hands and knees.", "Reach one arm forward and the opposite leg back.", "Hold for a breath. Switch sides."] },
  plank: { name: "Plank", slot: "core", strains: ["shoulder", "back"], ...secs(15, 30, 45), how: ["Forearms under your shoulders.", "Make a straight line from head to heels.", "Keep breathing. Stop if your back sags."] },

  march: { name: "High-knee march", slot: "cardio", gentle: true, strains: ["hip"], ...secs(40, 60, 75), how: ["Stand tall and march on the spot.", "Lift your knees as high as is comfortable.", "Swing your arms."] },
  stepjack: { name: "Step jack", slot: "cardio", gentle: true, strains: ["ankle", "shoulder"], ...secs(30, 45, 60), how: ["Step one foot out and raise both arms.", "Step back in and lower them.", "Switch sides. No jumping needed."] },
  climber: { name: "Mountain climber", slot: "cardio", opens: { after: "march", at: 60, start: 15 }, strains: ["wrist", "shoulder", "knee", "hip"], ...secs(null, 25, 40), how: ["Start at the top of a push-up.", "Bring one knee toward your chest.", "Switch legs at a steady pace."] },
  steady: { name: "Treadmill or bike", slot: "cardio", gear: "cardio", gentle: true, strains: ["knee", "ankle"], ...secs(120, 180, 240), how: ["Start easy.", "Go at a pace where you can still talk.", "Slow down for the last few seconds."] },

  chestopen: { name: "Chest opener", slot: "stretch", gentle: true, strains: ["shoulder"], ...secs(30, 40, 45), how: ["Stand tall and take your arms behind you.", "Open your chest and breathe slowly.", "Stop before it hurts."] },
  sidereach: { name: "Side reach", slot: "stretch", gentle: true, eachSide: true, strains: [], ...secs(20, 25, 30), how: ["Reach one arm overhead.", "Lean gently to the other side.", "Switch sides halfway."] },
  calfstretch: { name: "Calf stretch", slot: "stretch", gentle: true, eachSide: true, strains: ["ankle"], ...secs(20, 25, 30), how: ["Hands on a wall, one foot back.", "Press the back heel down.", "Switch sides halfway."] },
  catcow: { name: "Cat and cow", slot: "stretch", strains: ["wrist", "knee"], ...secs(30, 40, 45), how: ["Start on your hands and knees.", "Round your back slowly as you breathe out.", "Then let your belly drop as you breathe in."] },
  child: { name: "Child's pose", slot: "stretch", strains: ["knee", "ankle"], ...secs(30, 40, 45), how: ["Kneel and sit back on your heels.", "Reach your arms forward.", "Rest your forehead down and breathe."] },
} satisfies Record<string, Move>;
export type MoveId = keyof typeof MOVES;
export const moveOf = (id: MoveId): Move => MOVES[id];
const IDS = Object.keys(MOVES) as MoveId[];

const STRAIN_WORDS: Record<Strain, RegExp> = {
  knee: /knee|tuhod|\bacl\b|menisc/i,
  back: /\bback\b|likod|spine|spinal|\bdis[ck]\b|sciatic|scolio/i,
  shoulder: /shoulder|balikat|rotator|neck|leeg/i,
  wrist: /wrist|pulso|hand\b|kamay|carpal|elbow|siko/i,
  ankle: /ankle|bukung|\bfoot\b|\bfeet\b|\bpaa\b|heel|plantar|achilles|jump/i,
  hip: /\bhips?\b|balakang|groin|singit/i,
};
/** Body parts named in the free-text injuries. It only knows common words, so the app says what it found. */
export const strainsIn = (injuries: string) => (Object.keys(STRAIN_WORDS) as Strain[]).filter((s) => STRAIN_WORDS[s].test(injuries));

type Fit = Pick<Profile, "path" | "experience" | "equipment" | "sessionMinutes" | "injuries" | "healthFlags" | "trainingDays" | "weightKg" | "goalWeightKg" | "goal">;

/** What to do next time for one move. `level` is the experience it was worked out for, so changing that starts over. */
export type Next = { amount: number; day: string; level: Profile["experience"]; /** Workouts in a row that went well, or below zero, that didn't. */ row: number; /** The amount before it last changed. */ was?: number };
export type Grown = Partial<Record<MoveId, Next>>;

/** The starting amount of a move. Null while it is too much for this person. */
export function startOf(id: MoveId, level: Profile["experience"], grown: Grown = {}): number | null {
  const m = moveOf(id), from = m.opens && grown[m.opens.after as MoveId];
  return m.amount[level] ?? (from && from.level === level && from.amount >= m.opens!.at ? m.opens!.start : null);
}
const BREAK_DAYS = 21;
/** After three weeks or more without a gate, everything starts a little lower. */
export function wasAway(grown: Grown, day: string): boolean {
  const last = Object.values(grown).map((n) => n.day).sort().at(-1);
  return !!last && Date.parse(day) - Date.parse(last) >= BREAK_DAYS * 86_400_000;
}
/** How much to ask of a move today. */
export function aimFor(id: MoveId, level: Profile["experience"], grown: Grown, day: string): { amount: number; was?: number; fresh?: boolean } {
  const start = startOf(id, level, grown) ?? moveOf(id).amount.some, next = grown[id];
  if (next?.level !== level) return { amount: start, ...(moveOf(id).amount[level] === null && { fresh: true }) };
  if (!wasAway(grown, day)) return { amount: next.amount, ...(next.was && { was: next.was }) };
  const unit = moveOf(id).unit === "secs" ? 5 : 1;
  return { amount: Math.max(Math.min(start, next.amount), Math.round((next.amount * 0.8) / unit) * unit) };
}

function fits(id: MoveId, p: Fit, grown?: Grown): boolean {
  const m = moveOf(id);
  const hurt = strainsIn(p.injuries);
  return (
    startOf(id, p.experience, grown) !== null &&
    (!m.gear || p.equipment.includes(m.gear) || p.equipment.includes("gym")) &&
    (!p.healthFlags.length || !!m.gentle) &&
    !m.strains.some((s) => hurt.includes(s))
  );
}

/** Every move that suits this person for the same part of the workout. */
export const choicesFor = (slot: Slot, p: Fit, grown?: Grown) => IDS.filter((id) => moveOf(id).slot === slot && fits(id, p, grown));

export type Step = { move: MoveId; sets: number; amount: number; rest: number; warmup?: boolean; /** Weight of a dumbbell, once one is chosen. */ kg?: number; /** What was asked, which `amount` may be changed from. Warm-ups and stretches have none. */ aim?: Aim; was?: number; fresh?: boolean };
export type Aim = { sets: number; amount: number };
export type Plan = { kind: "train" | "recover"; monster: MonsterId; steps: Step[]; minutes: number; goal: Targets["mode"] };

/**
 * The parts of a workout, by goal and then path. Losing weight keeps its strength moves, because they
 * protect muscle, and moves more between them. Gaining is strength first.
 */
const SLOTS: Record<Targets["mode"], Record<Profile["path"], Slot[]>> = {
  lose: {
    vanguard: ["legs", "push", "cardio", "pull", "hinge", "cardio"],
    ranger: ["cardio", "legs", "cardio", "push", "core", "pull"],
    sentinel: ["cardio", "legs", "push", "cardio", "pull", "core"],
  },
  maintain: {
    vanguard: ["legs", "push", "pull", "hinge", "core", "legs"],
    ranger: ["cardio", "legs", "core", "cardio", "hinge", "push"],
    sentinel: ["legs", "push", "cardio", "pull", "core", "hinge"],
  },
  gain: {
    vanguard: ["legs", "push", "pull", "hinge", "push", "legs"],
    ranger: ["legs", "push", "pull", "hinge", "core", "legs"],
    sentinel: ["legs", "push", "pull", "hinge", "core", "push"],
  },
};
const REST = { new: 60, some: 50, regular: 45 };
/** Seconds added to each rest. Shorter keeps the heart working, longer lets muscles push harder. */
const REST_CHANGE = { lose: -15, maintain: 0, gain: 20 };
const MAX_SETS = { new: 12, some: 18, regular: 24 };

const workSecs = (s: Step) => {
  const m = moveOf(s.move);
  return (m.unit === "secs" ? s.amount : s.amount * 3.5) * (m.eachSide && m.unit === "reps" ? 2 : 1);
};
export const minutesOf = (steps: Step[]) => Math.max(1, Math.round(steps.reduce((sum, s) => sum + s.sets * (workSecs(s) + s.rest), 0) / 60));

export const isTrainingDay = (p: Pick<Profile, "trainingDays">, day: string) =>
  p.trainingDays.includes((["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const)[new Date(`${day}T00:00:00Z`).getUTCDay()]);

/** Today's gate. `rest` is for someone who chose to rest on a training day. The same day always gives the same one, and moves rotate from day to day. `grown` is how far each move has come. */
export function planFor(p: Fit, day: string, grown: Grown = {}, rest = false): Plan {
  const turn = Math.floor(Date.parse(day) / 86_400_000);
  // With a health condition the plan stays at its calmest, whatever the goal.
  const goal = trainingStyle(p);
  const step = (move: MoveId, sets: number, rest = REST[p.experience] + REST_CHANGE[goal]): Step => ({ move, sets, amount: startOf(move, p.experience, grown)!, rest });

  if (rest || !isTrainingDay(p, day)) {
    const steps = choicesFor("stretch", p).slice(0, 5).map((id) => step(id, 2, 10));
    return { kind: "recover", monster: guardianOn(day, true), steps, minutes: minutesOf(steps), goal };
  }

  const picked: MoveId[] = [];
  const add = (slot: Slot) => {
    const open = choicesFor(slot, p, grown).filter((id) => !picked.includes(id));
    // Muscle grows best against real weight, so use the equipment when there is some.
    const geared = goal === "gain" ? open.filter((id) => moveOf(id).gear) : [];
    const left = geared.length ? geared : open;
    if (left.length) picked.push(left[turn % left.length]);
  };
  SLOTS[goal][p.path].forEach(add);
  // Injuries can empty several slots, so fill up with anything that still suits them.
  for (const slot of ["cardio", "legs", "push", "pull", "core", "hinge", "stretch"] as const) if (picked.length < 4) add(slot);

  const warmup: Step[] = fits("march", p) ? [{ ...step("march", 1, 15), amount: 60, warmup: true }] : [];
  const budget = p.sessionMinutes * 60 - warmup.reduce((sum, s) => sum + workSecs(s) + s.rest, 0);
  // Start small, then add a set at a time while it still fits.
  // Gaining does more sets of fewer moves.
  const most = (p.sessionMinutes < 20 ? 3 : p.sessionMinutes < 35 ? 5 : 6) - (goal === "gain" && p.sessionMinutes >= 20 ? 1 : 0);
  const steps = picked.slice(0, most).map((id) => step(id, 1));
  const length = () => steps.reduce((sum, s) => sum + s.sets * (workSecs(s) + s.rest), 0);
  for (let sets = 2; sets <= 4; sets++) {
    for (const s of steps) {
      if (steps.reduce((n, x) => n + x.sets, 0) >= MAX_SETS[p.experience]) break;
      if (length() + workSecs(s) + s.rest <= budget) s.sets = sets;
    }
  }
  // The sets are chosen from the starting amounts, so doing more doesn't quietly cost a set. Well past the time one can
  // go, but only where the move still adds up to more than it did at first.
  const atFirst = new Map(steps.map((s) => [s, s.sets * s.amount]));
  for (const s of steps) Object.assign(s, aimFor(s.move, p.experience, grown, day));
  while (length() > budget * 1.2) {
    const longest = steps.filter((s) => s.sets > 1 && (s.sets - 1) * s.amount > atFirst.get(s)!).sort((a, b) => b.sets * workSecs(b) - a.sets * workSecs(a))[0];
    if (!longest) break;
    longest.sets--;
  }
  for (const s of steps) if (moveOf(s.move).slot !== "stretch") s.aim = { sets: s.sets, amount: s.amount };
  const all = [...warmup, ...steps];
  return { kind: "train", monster: guardianOn(day, false), steps: all, minutes: minutesOf(all), goal };
}

const GEAR_NAMES: Record<Gear, string> = { dumbbells: "dumbbells", bands: "resistance bands", pullup: "pull-up bar", cardio: "treadmill or bike" };
const GOAL_NOTES = {
  lose: "Built for losing weight: more moving, shorter rests, and strength moves to protect your muscle.",
  maintain: "Built for keeping your weight: a mix that follows your path.",
  gain: "Built for gaining muscle: strength first, more sets of fewer moves, and longer rests.",
};
/** Says in plain words why today's moves were picked. */
export function whyThisPlan(plan: Plan, p: Fit): string {
  if (plan.kind === "recover") return "A rest day, so this is gentle stretching for any goal. No equipment needed.";
  const gear = [...new Set(plan.steps.flatMap((s) => moveOf(s.move).gear ?? []))].map((g) => GEAR_NAMES[g]);
  const things = [...new Set(plan.steps.flatMap((s) => (s.move === "sitstand" ? "a chair" : s.move === "wallpush" ? "a wall" : s.move === "bagrow" ? "a backpack" : [])))];
  const list = (all: string[]) => (all.length > 1 ? `${all.slice(0, -1).join(", ")} and ${all.at(-1)}` : all[0]);
  const how = gear.length ? `Uses your ${list(gear)}.` : `No gym equipment today, just your body${things.length ? `, ${list(things)}` : ""}.`;
  return `${p.healthFlags.length ? "Gentle moves only, for your health." : GOAL_NOTES[plan.goal]} ${how}`;
}

export const MONSTERS = {
  knight: { name: "Ironhorn Knight", line: "It guards the gate. Break its armor." },
  wolf: { name: "Duskfang", line: "It hunts the lazy. Outlast it." },
  golem: { name: "Cragborn", line: "Slow, heavy, stubborn. Chip it down." },
  wisp: { name: "Drowse Wisp", line: "It feeds on stiff muscles. Breathe it away." },
} as const;
export type MonsterId = keyof typeof MONSTERS;
const TRAIN_MONSTERS: MonsterId[] = ["golem", "wolf", "knight"];
/** The guardian of a day. The history shows it too, so it must stay the same for past days. */
export const guardianOn = (day: string, rest: boolean): MonsterId =>
  rest ? "wisp" : TRAIN_MONSTERS[Math.floor(Date.parse(day) / 86_400_000) % TRAIN_MONSTERS.length];

/** Paid once a day for clearing the gate, on top of the day's own quest. */
export const GATE_BONUS: { xp: number; gold: number } = { xp: 15, gold: 10 };

/** Saved with the day. `sets` holds the repetitions or seconds done in each set, and `kg` its dumbbell, or 0 if not given. */
export type Workout = { minutes: number; feel?: Feel; moves: { id: string; sets: number[]; kg?: number[]; aim?: Aim }[] };
export const FEELS = { easy: "Easy", right: "Just right", hard: "Too hard" } as const;
export type Feel = keyof typeof FEELS;

export const KG_LIMITS = { min: 0.5, max: 100 };
/** Reads a typed dumbbell weight, accepting a decimal comma. Null if it isn't usable. */
export function parseLoad(text: string): number | null {
  const kg = Math.round(Number(text.trim().replace(",", ".") || NaN) * 10) / 10;
  return kg >= KG_LIMITS.min && kg <= KG_LIMITS.max ? kg : null;
}
/** A jump worth a second look, for typos and for safety. */
export const bigJump = (from: number | undefined, to: number | undefined) => !!from && !!to && to > from * 1.5 + 2;

/** Saves the day's workout and clears its training or stretching quest. Null when one was already saved. */
export function finishWorkout(progress: Progress, day: QuestDay, workout: Workout) {
  if (day.workout) return null;
  const quest = day.quests.find((q) => q.id === "train" || q.id === "recover");
  const cleared = (quest && setQuest(progress, day, quest.id, true)) ?? { progress, day };
  return { progress: applyReward(cleared.progress, GATE_BONUS, 1), day: { ...cleared.day, workout } };
}

/** The stat behind each hit, so getting stronger shows in the fight. */
export const statFor = (slot: Slot): Stat => (slot === "cardio" ? "end" : slot === "stretch" ? "agi" : slot === "core" ? "vit" : "str");
