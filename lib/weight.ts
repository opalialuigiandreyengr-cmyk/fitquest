export type WeighIn = { day: string; kg: number };

export const WEIGHT_LIMITS = { min: 35, max: 350 };
/** A bigger jump than this from the last weigh-in is probably a typo. */
export const SURPRISING_CHANGE_KG = 5;

export const dayNumber = (day: string) => Date.parse(`${day}T00:00:00Z`) / 86_400_000;
export const roundKg = (kg: number) => Math.round(kg * 10) / 10;

/** Average of each weigh-in with those from the six days before it. Smooths out water weight. */
export function trendOf(entries: WeighIn[]): WeighIn[] {
  return entries.map(({ day }, i) => {
    const end = dayNumber(day);
    const week = entries.slice(0, i + 1).filter((e) => end - dayNumber(e.day) < 7);
    return { day, kg: week.reduce((sum, e) => sum + e.kg, 0) / week.length };
  });
}

/** True when the trend falls by more than 1% of body weight a week, over at least ten days. */
export function losingTooFast(entries: WeighIn[]): boolean {
  const trend = trendOf(entries);
  const last = trend.at(-1);
  if (!last) return false;
  const first = trend.find((e) => dayNumber(last.day) - dayNumber(e.day) <= 21)!;
  const days = dayNumber(last.day) - dayNumber(first.day);
  return days >= 10 && ((first.kg - last.kg) / days) * 7 > first.kg * 0.01;
}

/** Reads typed weight, accepting a decimal comma. Returns null if it isn't usable. */
export function parseKg(text: string): number | null {
  const kg = roundKg(Number(text.trim().replace(",", ".") || NaN));
  return kg >= WEIGHT_LIMITS.min && kg <= WEIGHT_LIMITS.max ? kg : null;
}
