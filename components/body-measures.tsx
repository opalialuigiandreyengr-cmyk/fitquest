"use client";

import { useState } from "react";
import { showsBmi } from "@/lib/body";
import { api } from "@/lib/client";
import { formatDay, today } from "@/lib/date";
import type { Hero } from "@/lib/hero";
import { changeOf, parseCm, PART_IDS, PARTS, seriesOf, SURPRISING_CM, waistAim, type Part, type Sizes } from "@/lib/measure";
import { BodyTape } from "./art/body-tape";
import { Icon } from "./icons";
import { SizeChart } from "./size-chart";
import { ErrorText, Field, Panel, PanelTitle } from "./ui";

export function BodyMeasures({ hero }: { hero: Hero }) {
  const [part, setPart] = useState<Part>("waist");
  // Measuring the body can do harm with an eating disorder, and means little in pregnancy.
  if (!showsBmi(hero.profile)) {
    return <Panel><p>Body measurements are off for your health settings. Your habits matter more than any number here.</p></Panel>;
  }

  const all = hero.measured ?? [];
  const series = seriesOf(all, part), change = changeOf(series);
  const aim = waistAim(hero.profile.heightCm);
  const last = series.at(-1)?.cm;

  return (
    <>
      <Panel lit className="space-y-4">
        <div className="flex items-stretch gap-3">
          <BodyTape part={part} className="w-[42%] shrink-0 self-center" />
          <div role="group" aria-label="Body part" className="grid flex-1 gap-2">
            {PART_IDS.map((id) => {
              const own = seriesOf(all, id).at(-1);
              return (
                <button key={id} type="button" className="part" aria-pressed={part === id} onClick={() => setPart(id)}>
                  <span>{PARTS[id].label}</span>
                  <span className="font-display text-lg font-semibold">{own ? `${own.cm} cm` : <span className="text-mist">–</span>}</span>
                </button>
              );
            })}
          </div>
        </div>
        <p><strong className="font-medium">{PARTS[part].label}:</strong> {PARTS[part].how}</p>
      </Panel>

      <MeasureForm hero={hero} onFocus={setPart} />

      {series.length > 0 && (
        <Panel className="space-y-3">
          <PanelTitle icon="progress">{PARTS[part].label}</PanelTitle>
          {change !== null && <p>{change ? `${Math.abs(change)} cm ${change < 0 ? "down" : "up"}` : "No change"} since {formatDay(series[0].day)}.</p>}
          {series.length > 1 ? <SizeChart key={part} name={PARTS[part].label} series={series} aim={part === "waist" ? aim : undefined} /> : <p className="text-mist">Your first one is saved. The line starts with your second, on another day.</p>}
          {part === "waist" && last !== undefined && (
            <p className="readout">{last <= aim ? `Your waist is under half your height. That's a healthy sign for your heart.` : `A healthy aim is a waist under half your height. For you that's ${aim} cm or less. Small steps count.`}</p>
          )}
        </Panel>
      )}

      {all.length > 0 && <History hero={hero} />}
    </>
  );
}

function MeasureForm({ hero, onFocus }: { hero: Hero; onFocus: (part: Part) => void }) {
  const day = today();
  const all = hero.measured ?? [];
  const saved = all.find((m) => m.day === day);
  const [text, setText] = useState(() => Object.fromEntries(PART_IDS.map((p) => [p, saved?.[p]?.toString() ?? ""])) as Record<Part, string>);
  const [errors, setErrors] = useState<Partial<Record<Part, string>>>({});
  const [unsure, setUnsure] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [news, setNews] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNews("");
    const sizes: Sizes = {}, wrong: typeof errors = {}, odd: string[] = [];
    for (const p of PART_IDS) {
      const cm = parseCm(p, text[p]);
      if (cm === null) wrong[p] = `Use ${PARTS[p].min} to ${PARTS[p].max} cm.`;
      else if (cm !== undefined) {
        sizes[p] = cm;
        const before = seriesOf(all.filter((m) => m.day !== day), p).at(-1)?.cm;
        if (before !== undefined && Math.abs(cm - before) > SURPRISING_CM[p]) odd.push(`${PARTS[p].label} was ${before} cm last time.`);
      }
    }
    setErrors(wrong);
    if (Object.keys(wrong).length) return;
    if (!Object.keys(sizes).length && !saved) return setError("Fill in at least one.");
    const doubt = odd.join(" ");
    if (doubt && unsure !== doubt) return setUnsure(doubt);
    setBusy(true);
    try {
      await api("/api/measure", { method: "POST", body: { day, sizes } });
      setUnsure("");
      setNews("Saved.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel className="space-y-4">
      <PanelTitle icon="tape">{saved ? "Measured today" : "Measure today"}</PanelTitle>
      <form onSubmit={save} noValidate className="space-y-4">
        <div className="grid grid-cols-2 gap-3 *:min-w-0">
          {PART_IDS.map((p) => (
            <Field key={p} label={PARTS[p].label} unit="cm" inputMode="decimal" autoComplete="off" maxLength={6} value={text[p]} error={errors[p]}
              placeholder={seriesOf(all, p).at(-1)?.cm.toString()} onFocus={() => onFocus(p)}
              onChange={(e) => { setText({ ...text, [p]: e.target.value }); setErrors({ ...errors, [p]: undefined }); setUnsure(""); setNews(""); setError(""); }} />
          ))}
        </div>
        {unsure && <p role="alert" className="flex gap-3"><Icon name="warning" className="size-6 shrink-0 text-gold" />{unsure} If today&apos;s number is right, save again.</p>}
        <ErrorText>{error}</ErrorText>
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Saving…" : unsure ? "Yes, save it" : saved ? "Update" : "Save"}</button>
        <p role="status" className={news ? "text-gold" : "text-base text-mist"}>{news || "Fill in only what you want. Every two to four weeks is plenty, in the morning before you eat."}</p>
      </form>
    </Panel>
  );
}

function History({ hero }: { hero: Hero }) {
  const [sure, setSure] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function remove(day: string) {
    if (sure !== day) return setSure(day);
    setBusy(true);
    setError("");
    try {
      await api("/api/measure", { method: "POST", body: { remove: day } });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      setSure("");
    }
  }
  return (
    <Panel>
      <details>
        <summary className="flex min-h-11 cursor-pointer items-center text-glow underline underline-offset-4">All measurements</summary>
        <ul aria-label="All measurements" className="divide-y divide-line">
          {[...hero.measured!].reverse().map((m) => (
            <li key={m.day} className="flex items-center gap-3 py-2">
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{formatDay(m.day)}, {m.day.slice(0, 4)}</span>
                <span className="block text-base leading-snug text-mist">{PART_IDS.filter((p) => m[p] !== undefined).map((p) => `${PARTS[p].label} ${m[p]}`).join(", ")} cm</span>
              </span>
              <button type="button" className="text-link shrink-0" disabled={busy} aria-label={`${sure === m.day ? "Confirm: remove" : "Remove"} ${formatDay(m.day)}`} onClick={() => remove(m.day)}>{sure === m.day ? "Tap again" : "Remove"}</button>
            </li>
          ))}
        </ul>
        <ErrorText>{error}</ErrorText>
      </details>
    </Panel>
  );
}
