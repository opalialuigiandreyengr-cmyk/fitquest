import { z } from "zod";

/** Where to measure, and the sizes that can be right for an adult, in cm. */
export const PARTS = {
  waist: { label: "Waist", min: 40, max: 250, how: "Halfway between your lowest rib and your hip bone. Breathe out, and don't pull your stomach in." },
  chest: { label: "Chest", min: 50, max: 250, how: "Around the fullest part, with the tape level at the back and your arms down." },
  hips: { label: "Hips", min: 50, max: 250, how: "Around the widest part of your bottom, with your feet together." },
  arm: { label: "Arm", min: 15, max: 80, how: "Halfway between shoulder and elbow, arm relaxed. Use the same arm every time." },
} as const;
export type Part = keyof typeof PARTS;
export const PART_IDS = Object.keys(PARTS) as Part[];

/** One day's measurements in cm. Any part can be left out. */
export type Measured = { day: string } & Partial<Record<Part, number>>;
export type Sizes = Partial<Record<Part, number>>;
/** About four years of weekly measuring. They live on the hero's document. */
export const MAX_MEASURED = 200;
/** A bigger jump than this is probably a typo. */
export const SURPRISING_CM = { waist: 8, chest: 8, hips: 8, arm: 4 } as const;

const round = (cm: number) => Math.round(cm * 10) / 10;
const size = (p: Part) => z.number().min(PARTS[p].min).max(PARTS[p].max).transform(round).optional();
export const sizesSchema = z.object({ waist: size("waist"), chest: size("chest"), hips: size("hips"), arm: size("arm") });

/** Reads a typed size, accepting a decimal comma. Undefined if empty, null if it can't be right. */
export function parseCm(part: Part, text: string): number | null | undefined {
  if (!text.trim()) return undefined;
  const cm = round(Number(text.trim().replace(",", ".")));
  return cm >= PARTS[part].min && cm <= PARTS[part].max ? cm : null;
}

/** Puts a day's sizes in place of what it had. With no sizes the day goes away. Oldest first. */
export function saveMeasured(all: Measured[] = [], day: string, sizes: Sizes): Measured[] {
  const kept = Object.fromEntries(Object.entries(sizes).filter(([, cm]) => cm !== undefined));
  const others = all.filter((m) => m.day !== day);
  return (Object.keys(kept).length ? [...others, { day, ...kept }] : others).sort((a, b) => a.day.localeCompare(b.day)).slice(-MAX_MEASURED);
}

export const seriesOf = (all: Measured[] = [], part: Part) => all.flatMap((m) => (m[part] === undefined ? [] : [{ day: m.day, cm: m[part] }]));
export const changeOf = (series: { cm: number }[]) => (series.length > 1 ? round(series.at(-1)!.cm - series[0].cm) : null);

/** The widest waist that is still under half the height, in whole cm. */
export const waistAim = (heightCm: number) => Math.ceil(heightCm / 2) - 1;
