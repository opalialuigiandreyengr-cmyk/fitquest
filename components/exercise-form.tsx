"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ACTIVITIES, ACTIVITY_TYPES, activitySchema, kindOf, LIMITS, speedText, tooFast, type Activity, type ActivityType } from "@/lib/activity";
import { withChanges } from "@/lib/changes";
import { today } from "@/lib/date";
import type { Hero } from "@/lib/hero";
import { keep, pending } from "@/lib/outbox";
import { Icon } from "./icons";
import { ErrorText, Field, Panel, PanelTitle } from "./ui";
import { useDays } from "./use-days";

type Row = { key: number; name: string; sets: string; reps: string; kg: string };
const numberOf = (text: string) => Number(text.trim().replace(",", ".") || NaN);

/** Saves for today. Throws, in words for the screen, when it can't be. */
export async function saveActivity(hero: Hero, saved: Parameters<typeof withChanges>[2], add: Activity) {
  const day = today();
  const now = withChanges(hero, day, saved, pending());
  if ((now?.acts?.length ?? 0) >= LIMITS.perDay) throw new Error(`That's already ${LIMITS.perDay} exercises today. Remove one in the Log tab first.`);
  await keep({ kind: "activity", day, data: { add } });
}

/** Exercise typed in by hand: anything from basketball to a treadmill walk. */
export function ExerciseForm({ uid, hero }: { uid: string; hero: Hero }) {
  const router = useRouter();
  const [type, setType] = useState<ActivityType>("walk");
  const [minutes, setMinutes] = useState("");
  const [km, setKm] = useState("");
  const [note, setNote] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [errors, setErrors] = useState<{ minutes?: string; km?: string; sets?: string; note?: string; save?: string }>({});
  const [busy, setBusy] = useState(false);
  const day = today(), { days } = useDays(uid, day, day);
  const kind = kindOf(type), mins = numberOf(minutes), dist = kind.distance ? numberOf(km) : NaN;
  const edit = (key: number, patch: Partial<Row>) => { setRows(rows.map((r) => (r.key === key ? { ...r, ...patch } : r))); setErrors({}); };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const found: typeof errors = {};
    if (!(Number.isInteger(mins) && mins >= 1 && mins <= LIMITS.minutes)) found.minutes = `Enter whole minutes, from 1 to ${LIMITS.minutes}.`;
    if (kind.distance && km.trim() && !(dist >= 0.01 && dist <= LIMITS.km)) found.km = `Enter a distance up to ${LIMITS.km} km, or leave it empty.`;
    else if (!found.minutes && tooFast({ type, minutes: mins, km: dist || undefined })) found.km = "That's faster than anyone can go. Check the time and the distance.";
    if (type === "other" && !note.trim()) found.note = "Say what you did.";
    const sets = kind.sets ? rows.map((r) => ({ name: r.name.trim(), sets: numberOf(r.sets), reps: numberOf(r.reps), ...(r.kg.trim() && { kg: numberOf(r.kg) }) })) : [];
    const add = { id: crypto.randomUUID(), type, minutes: mins, ...(dist && { km: dist }), ...(note.trim() && { note: note.trim() }), ...(sets.length && { sets }) };
    const parsed = Object.keys(found).length ? null : activitySchema.safeParse(add);
    if (parsed && !parsed.success) found.sets = "Each move needs a name, sets (up to 20) and reps. The weight can stay empty.";
    setErrors(found);
    if (!parsed?.success) return;
    setBusy(true);
    try {
      await saveActivity(hero, days?.[day] ?? null, parsed.data);
      router.push("/log", { transitionTypes: ["pop"] });
    } catch (error) {
      setErrors({ save: (error as Error).message });
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Panel lit className="space-y-4">
        <PanelTitle icon={kind.icon}>What did you do?</PanelTitle>
        <div role="group" aria-label="Kind of exercise" className="grid grid-cols-3 gap-2">
          {ACTIVITY_TYPES.map((t) => (
            <button key={t} type="button" className="kind" aria-pressed={type === t} onClick={() => { setType(t); setErrors({}); }}><Icon name={ACTIVITIES[t].icon} className="size-7" />{ACTIVITIES[t].label}</button>
          ))}
        </div>
      </Panel>
      <Panel className="space-y-4">
        <PanelTitle icon="recent">How long?</PanelTitle>
        <div role="group" aria-label="Quick minutes" className="grid grid-cols-4 gap-2">
          {[15, 30, 45, 60].map((m) => <button key={m} type="button" className="kind min-h-12!" aria-pressed={minutes === String(m)} onClick={() => { setMinutes(String(m)); setErrors({}); }}>{m}</button>)}
        </div>
        <Field label="Minutes" inputMode="numeric" value={minutes} error={errors.minutes} onChange={(e) => { setMinutes(e.target.value); setErrors({}); }} />
        {kind.distance && <Field label="Distance" unit="km, if you know it" inputMode="decimal" value={km} error={errors.km} onChange={(e) => { setKm(e.target.value); setErrors({}); }}
          hint={mins > 0 && dist > 0 && !tooFast({ type, minutes: mins, km: dist }) && type !== "swim" ? `That's ${speedText(type, dist * 1000, mins * 60)}.` : undefined} />}
        {kind.sets && (
          <fieldset className="space-y-3">
            <legend className="mb-1.5 font-medium">Moves <span className="text-mist">(if you like)</span></legend>
            {rows.map((r, i) => (
              <div key={r.key} className="readout space-y-3">
                <Field label={`Move ${i + 1}`} placeholder="Bench press" maxLength={40} value={r.name} onChange={(e) => edit(r.key, { name: e.target.value })} />
                <div className="grid grid-cols-3 gap-2 *:min-w-0">
                  <Field label="Sets" inputMode="numeric" value={r.sets} onChange={(e) => edit(r.key, { sets: e.target.value })} />
                  <Field label="Reps" inputMode="numeric" value={r.reps} onChange={(e) => edit(r.key, { reps: e.target.value })} />
                  <Field label="Kg" inputMode="decimal" value={r.kg} onChange={(e) => edit(r.key, { kg: e.target.value })} />
                </div>
                <button type="button" className="text-link" onClick={() => setRows(rows.filter((x) => x.key !== r.key))}>Remove this move</button>
              </div>
            ))}
            {rows.length < LIMITS.sets && <button type="button" className="btn w-full" onClick={() => setRows([...rows, { key: (rows.at(-1)?.key ?? 0) + 1, name: "", sets: "3", reps: "10", kg: "" }])}><Icon name="add" className="size-5" />Add a move</button>}
            <ErrorText>{errors.sets}</ErrorText>
          </fieldset>
        )}
        <Field label={type === "other" ? "What was it?" : "Note"} unit={type === "other" ? undefined : "if you like"} maxLength={LIMITS.note} value={note} error={errors.note} onChange={(e) => { setNote(e.target.value); setErrors({}); }} />
        <ErrorText>{errors.save}</ErrorText>
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Saving…" : "Save exercise"}</button>
      </Panel>
    </form>
  );
}
