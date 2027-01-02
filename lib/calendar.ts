import type { QuestDay } from "./quests";

/** The month `back` months before the day's own, as YYYY-MM. */
export function monthOf(day: string, back = 0): string {
  const [year, month] = day.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1 - back, 1)).toISOString().slice(0, 7);
}

/** Every day of a month, and how many blanks come before it in a week that starts on Monday. */
export function monthGrid(month: string) {
  const [year, number] = month.split("-").map(Number);
  const length = new Date(Date.UTC(year, number, 0)).getUTCDate();
  return {
    blanks: (new Date(Date.UTC(year, number - 1, 1)).getUTCDay() + 6) % 7,
    days: Array.from({ length }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`),
  };
}

/** How full a day was: 0 nothing, 1 up to two quests or only the easy one, 2 most of them, 3 all clear. */
export function levelOf(day: QuestDay | undefined): 0 | 1 | 2 | 3 {
  const done = day?.done.length ?? 0;
  if (!done) return day?.minimum ? 1 : 0;
  return done >= day!.quests.length ? 3 : done >= 3 ? 2 : 1;
}

/** Whether anything at all was saved that day. Undoing everything leaves an empty document behind. */
export const hasEntries = (day: QuestDay | undefined) => !!day && !!(day.done.length || day.minimum || day.workout || day.acts?.length || day.meals?.length || day.drinks?.length || day.sleep || day.mood);
