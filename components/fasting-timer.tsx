"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatDay, today } from "@/lib/date";
import { clockText, clockValue, FAST_IDS, fastingBlock, fastNow, FASTS, lastTimeAt, lengthOf, nextStart, type Fast, type FastHours } from "@/lib/fasting";
import type { Hero } from "@/lib/hero";
import { sleepText as timeText } from "@/lib/sleep";
import { FastGlass } from "./art/fast-glass";
import { Icon } from "./icons";
import { RowLink, Rows } from "./rows";
import { ErrorText, Field, Panel, PanelTitle } from "./ui";

/** The time now, kept fresh while the screen is open and right after coming back to it. */
function useNow(every = 5000) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const update = () => setNow(Date.now());
    const timer = setInterval(update, every);
    document.addEventListener("visibilitychange", update);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", update); };
  }, [every]);
  return now;
}

/** Runs one save at a time and keeps its problem, if any. */
function useSave() {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  async function save(what: string, body: unknown) {
    setBusy(what);
    setError("");
    try {
      await api("/api/fast", { method: "POST", body });
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy("");
    }
  }
  return { busy, error, save };
}

/** The way in from the Log tab. Not shown to anyone who shouldn't fast. */
export function FastingRow({ hero }: { hero: Hero }) {
  const now = useNow(15_000), fast = hero.fasting?.now;
  if (fastingBlock(hero.profile) && !fast) return null;
  const at = fast && fastNow(fast, now);
  return <Rows><RowLink href="/log/fasting" icon="fast" label="Fasting timer" value={!at ? "If you like" : at.done ? "Time to eat" : `${timeText(at.minutes)} of ${fast!.hours} h`} /></Rows>;
}

export function FastingTimer({ hero }: { hero: Hero }) {
  const now = useNow();
  const fast = hero.fasting?.now, block = fastingBlock(hero.profile);
  if (block && !fast) {
    return (
      <Panel><p>{block === "health"
        ? "The fasting timer is off for your health settings. Going long without food can be risky for you, so ask your doctor before you try it."
        : "The fasting timer is off while your weight is under the healthy range. Regular meals will help you more."}</p></Panel>
    );
  }
  return (
    <>
      {fast ? <Running key={fast.start} fast={fast} now={now} /> : <Start hero={hero} now={now} />}
      <Panel className="space-y-3">
        <PanelTitle icon="shield">Stay safe</PanelTitle>
        <ul className="list-disc space-y-2 pl-5">
          <li>Keep drinking water. Plain tea and black coffee are fine too.</li>
          <li>Dizzy, shaky, confused or unwell? Eat something now. If it doesn&apos;t pass, get medical help.</li>
          <li>If you take medicine, ask your doctor before you fast.</li>
          <li>When you eat, still eat enough to reach your daily calories and protein.</li>
        </ul>
        <p className="text-base text-mist">Fasting isn&apos;t magic. It only helps some people snack less at night. It gives no XP, and skipping it costs nothing.</p>
      </Panel>
      {!!hero.fasting?.past?.length && <Past hero={hero} />}
    </>
  );
}

function Start({ hero, now }: { hero: Hero; now: number }) {
  const [hours, setHours] = useState<FastHours>(hero.fasting?.past?.at(-1)?.hours ?? 12);
  const [ate, setAte] = useState<string>();
  const { busy, error, save } = useSave();
  const value = ate ?? clockValue(now);
  const start = ate ? lastTimeAt(ate, now) : now;
  const next = nextStart(hero.fasting);
  if (next > now) {
    return (
      <Panel lit className="space-y-4 text-center">
        <FastGlass share={0} running={false} className="mx-auto w-44" />
        <p className="font-display text-2xl font-semibold">Time to eat well</p>
        <p role="status">Your next fast can start from {clockText(next)}. Until then, enjoy proper meals.</p>
      </Panel>
    );
  }
  return (
    <Panel lit className="space-y-4">
      <FastGlass share={0} running={false} className="mx-auto w-44" />
      <div role="group" aria-label="How long" className="grid gap-2">
        {FAST_IDS.map((h) => (
          <button key={h} type="button" className="part" aria-pressed={hours === h} onClick={() => setHours(h)}>
            <span className="font-display text-lg font-semibold">{FASTS[h].label}</span><span className="text-base text-mist">{FASTS[h].hint}</span>
          </button>
        ))}
      </div>
      <form className="space-y-4" noValidate onSubmit={(e) => { e.preventDefault(); save("start", { start, hours }); }}>
        <Field label="I finished eating at" type="time" value={value} onChange={(e) => setAte(e.target.value || undefined)} />
        <p role="status" className="readout">You can eat again from {clockText(start + hours * 3_600_000)}.</p>
        <ErrorText>{error}</ErrorText>
        <button className="btn btn-primary w-full" disabled={!!busy}>{busy ? "Starting…" : `Start ${hours} hours`}</button>
      </form>
    </Panel>
  );
}

function Running({ fast, now }: { fast: Fast; now: number }) {
  const { minutes, share, until, done, over } = fastNow(fast, now);
  const [earlier, setEarlier] = useState(false);
  const [ate, setAte] = useState("");
  const [sure, setSure] = useState(false);
  const { busy, error, save } = useSave();
  // After the limit, the time of eating was probably a while ago.
  const asking = earlier || over, value = ate || clockValue(over ? until : now);
  // The box only holds whole minutes, so an unchanged suggestion saves the exact moment instead.
  const at = () => (asking && ate ? Math.max(fast.start, lastTimeAt(ate, Date.now())) : over ? until : Date.now());
  return (
    <Panel lit className="space-y-4 text-center">
      <FastGlass share={share} running={!over} className="mx-auto w-52" />
      <div role="timer" aria-label="Time without food">
        <p className={`font-display text-4xl font-bold tabular-nums ${done ? "text-gold" : ""}`}>{timeText(minutes)}</p>
        <p className="mt-1 text-mist">of {fast.hours} hours, since {clockText(fast.start)}</p>
      </div>
      <p role="status" className={done ? "text-gold" : ""}>
        {over ? "The timer stopped at 16 hours. Eat something now if you haven't, then say when you ate." : done ? "You reached your goal. Time to eat!" : `You can eat from ${clockText(until)}. Stopping sooner is fine too.`}
      </p>
      <form className="space-y-4 text-left" noValidate onSubmit={(e) => { e.preventDefault(); save("end", { end: at() }); }}>
        {asking && <Field label="I ate at" type="time" value={value} onChange={(e) => setAte(e.target.value)} />}
        <ErrorText>{error}</ErrorText>
        <button className="btn btn-primary w-full" disabled={!!busy}>{busy === "end" ? "Saving…" : asking ? "Save" : "I'm eating now"}</button>
      </form>
      <div className="flex flex-wrap justify-between gap-x-4">
        {over ? <span /> : <button type="button" className="text-link" onClick={() => setEarlier(!earlier)}>{earlier ? "I'm eating now" : "I ate earlier"}</button>}
        <button type="button" className="text-link" disabled={!!busy} onClick={() => (sure ? save("drop", { end: null }) : setSure(true))}>{busy === "drop" ? "Stopping…" : sure ? "Tap again to stop" : "Stop without saving"}</button>
      </div>
    </Panel>
  );
}

function Past({ hero }: { hero: Hero }) {
  const [sure, setSure] = useState(0);
  const { busy, error, save } = useSave();
  return (
    <Panel className="space-y-2">
      <PanelTitle icon="calendar">Last fasts</PanelTitle>
      <ul aria-label="Last fasts" className="divide-y divide-line">
        {hero.fasting!.past!.slice(-7).reverse().map((f) => (
          <li key={f.start} className="flex items-center gap-3 py-2">
            <Icon name={f.end - f.start >= f.hours * 3_600_000 ? "check" : "fast"} className="size-5 shrink-0 text-glow" />
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{timeText(lengthOf(f))}</span>
              <span className="block text-base leading-snug text-mist">{formatDay(today(new Date(f.end)))}, {clockText(f.start)} to {clockText(f.end)}</span>
            </span>
            <button type="button" className="text-link shrink-0" disabled={!!busy} aria-label={`${sure === f.start ? "Confirm: remove" : "Remove"} the fast of ${formatDay(today(new Date(f.end)))}`}
              onClick={async () => { if (sure !== f.start) return setSure(f.start); await save("remove", { remove: f.start }); setSure(0); }}>{sure === f.start ? "Tap again" : "Remove"}</button>
          </li>
        ))}
      </ul>
      <ErrorText>{error}</ErrorText>
    </Panel>
  );
}
