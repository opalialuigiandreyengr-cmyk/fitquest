import { kmText, nameOf, setText } from "./activity";
import { showsBmi } from "./body";
import { hasEntries } from "./calendar";
import type { ChatMessage } from "./chats";
import { today } from "./date";
import { lengthOf } from "./fasting";
import type { Hero } from "./hero";
import { totalsOf } from "./meals";
import { PART_IDS, PARTS } from "./measure";
import { moodLabel } from "./mood";
import type { QuestDay } from "./quests";
import { totalMl } from "./water";
import { MOVES } from "./workout";

/** Everything FitQuest keeps about someone, apart from their email and AI key. */
export type Records = {
  hero: Hero;
  days: Record<string, QuestDay>;
  weights: { day: string; kg: number }[];
  chats: { title: string; at: number; messages: ChatMessage[] }[];
};

type Cell = string | number | undefined;

/** One cell. Text that a spreadsheet would run as a formula gets a quote in front, which keeps it as text. */
function cell(value: Cell): string {
  if (value === undefined) return "";
  if (typeof value === "number") return String(value);
  const safe = /^[\s]*[=+\-@]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** The days that have anything to show, oldest first. */
export function daysIn({ hero, days, weights }: Pick<Records, "hero" | "days" | "weights">): string[] {
  const all = [...Object.keys(days).filter((d) => hasEntries(days[d])), ...weights.map((w) => w.day), ...(hero.measured ?? []).map((m) => m.day), ...(hero.fasting?.past ?? []).map((f) => today(new Date(f.end)))];
  return [...new Set(all)].sort();
}

/** One row a day, for Excel, Numbers or Google Sheets. Body numbers are left out where the app hides them too. */
export function dailySheet(records: Records): string {
  const { hero, days, weights } = records;
  const body = showsBmi(hero.profile);
  const kg = new Map(weights.map((w) => [w.day, w.kg])), sizes = new Map((hero.measured ?? []).map((m) => [m.day, m]));
  const fasts = new Map((hero.fasting?.past ?? []).map((f) => [today(new Date(f.end)), Math.round(lengthOf(f) / 6) / 10]));
  type Column = [title: string, value: (day: string, d: QuestDay | undefined) => Cell];
  const columns: Column[] = [
    ["Date", (day) => day],
    ["Quests cleared", (_, d) => d?.done.length],
    ["Quests that day", (_, d) => d?.quests.length],
    ["Water (ml)", (_, d) => (d?.drinks?.length ? totalMl(d.drinks) : undefined)],
    ...(body ? [["Calories", (_, d) => (d?.meals?.length ? Math.round(totalsOf(d.meals).kcal) : undefined)] as Column] : []),
    ["Protein (g)", (_, d) => (d?.meals?.length ? totalsOf(d.meals).proteinG : undefined)],
    ["Food", (_, d) => d?.meals?.map((m) => `${m.name}${m.qty === 1 ? "" : ` x${m.qty}`}`).join("; ")],
    ["Fast (hours)", (day) => fasts.get(day)],
    ["Sleep (hours)", (_, d) => d?.sleep && Math.round(d.sleep.minutes / 6) / 10],
    ["Went to bed", (_, d) => d?.sleep?.bed],
    ["Woke up", (_, d) => d?.sleep?.wake],
    ["Mood (1 to 5)", (_, d) => d?.mood?.level],
    ["Mood", (_, d) => d?.mood && moodLabel(d.mood.level)],
    ["Note", (_, d) => d?.mood?.note],
    ["Workout (min)", (_, d) => d?.workout?.minutes],
    ["Exercises", (_, d) => d?.workout?.moves.map(({ id, sets, kg: load }) => {
      const move = id in MOVES ? MOVES[id as keyof typeof MOVES] : undefined;
      return `${move?.name ?? id} ${sets.map((n, i) => `${n}${move?.unit === "secs" ? " s" : ""}${load?.[i] ? ` at ${load[i]} kg` : ""}`).join(", ")}`;
    }).join("; ")],
    ["Other exercise (min)", (_, d) => d?.active],
    ["Distance (km)", (_, d) => { const km = (d?.acts ?? []).reduce((n, a) => n + (a.km ?? 0), 0); return km ? Math.round(km * 100) / 100 : undefined; }],
    ["Other exercise", (_, d) => d?.acts?.map((a) => [nameOf(a), a.km && kmText(a.km), `${a.minutes} min`, ...(a.sets ?? []).map((s) => `${s.name} ${setText(s)}`), a.type !== "other" && a.note].filter(Boolean).join(", ")).join("; ")],
    ...(body ? [["Weight (kg)", (day) => kg.get(day)] as Column, ...PART_IDS.map((p): Column => [`${PARTS[p].label} (cm)`, (day) => sizes.get(day)?.[p]])] : []),
  ];
  const rows = [columns.map(([title]) => cell(title)), ...daysIn(records).map((day) => columns.map(([, value]) => cell(value(day, days[day]))))];
  // The mark at the start tells Excel to read ñ and emoji correctly.
  return "\uFEFF" + rows.map((r) => r.join(",")).join("\r\n") + "\r\n";
}

/** Saved times arrive as database objects. This writes them as plain text, all the way down. */
export function plain(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(plain);
  if (!value || typeof value !== "object") return value;
  if ("toDate" in value && typeof value.toDate === "function") return (value.toDate() as Date).toISOString();
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, plain(v)]));
}

/** A full copy of everything, for safekeeping. */
export const fullCopy = (records: Records, day: string) => JSON.stringify({ app: "FitQuest", version: 1, savedOn: day, ...(plain(records) as Records) }, null, 2);

export const sizeText = (bytes: number) => (bytes < 1000 ? "under 1 KB" : bytes < 1_000_000 ? `${Math.round(bytes / 1000)} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`);
