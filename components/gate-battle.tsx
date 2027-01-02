"use client";

import { useEffect, useRef, useState } from "react";
import { rankFor } from "@/lib/game";
import { fullEffects, setEffects, useEffects } from "@/lib/effects";
import { beats, canRecord, isRecord, markText, newRecords } from "@/lib/feats";
import { growthOf, HEAVIER, heavier } from "@/lib/growth";
import { play, setSound, soundOn, wakeSound } from "@/lib/sound";
import { aimFor, bigJump, choicesFor, FEELS, GATE_BONUS, KG_LIMITS, MONSTERS, moveOf, parseLoad, statFor, strainsIn, wasAway, whyThisPlan, type Feel, type Plan } from "@/lib/workout";
import { Dungeon, HunterBack } from "./art/dungeon";
import { Embers } from "./art/embers";
import { Monster } from "./art/monsters";
import { MoveFigure } from "./art/move-figure";
import { useGame } from "./game";
import { canWin, changeStep, finishNow, hold, READY_MS, resultOf, setsDone, setsLeft, skipMove, startRun, stopTimer, strike, type Run } from "./gate-run";
import { Icon } from "./icons";
import { useFeats } from "./use-workouts";
import { Mark } from "./mark";
import { ErrorText } from "./ui";

export const TONES = { golem: "#4cc3ff", wolf: "#b18cff", knight: "#ff5f86", wisp: "#ffcb5c" };
const unit = (move: Plan["steps"][number]["move"]) => (moveOf(move).unit === "secs" ? "seconds" : "reps");

/** The workout as a fight. Every finished set hits the guardian, and the rest timer charges the next one. */
export function GateBattle({ plan, run, save, onClose }: { plan: Plan; run: Run | null; save: (run: Run | null) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const beast = useRef<HTMLDivElement>(null);
  const hunter = useRef<HTMLDivElement>(null);
  const { day, hero, saveWorkout } = useGame();
  const [now, setNow] = useState(() => Date.now());
  const [blow, setBlow] = useState<{ n: number; damage: number; big: boolean; record?: boolean }>({ n: 0, damage: 0, big: false });
  const [help, setHelp] = useState(false);
  /** The weight as typed. Undefined shows the saved one. */
  const [typedKg, setTypedKg] = useState<string>();
  const [sound, setSoundOn] = useState(soundOn);
  const [feel, setFeel] = useState<Feel>();
  const [sure, setSure] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const effects = useEffects();
  // Updates once the reward is saved, which must not hide the records on the last screen.
  const live = useFeats();
  const [feats, setFeats] = useState(live);
  if (!busy && feats !== live) setFeats(live);

  const monster = run?.monster ?? plan.monster;
  const step = run?.steps[run.at];
  const move = step && moveOf(step.move);
  const over = run?.phase === "won" || run?.phase === "short";
  const timed = run?.phase === "hold" || run?.phase === "rest";
  const left = timed ? Math.max(0, run.until - now) : 0;
  const total = run ? setsDone(run) + setsLeft(run) : 1;
  const health = !run ? 1 : run.phase === "won" ? 0 : setsLeft(run) / total;

  useEffect(() => ref.current?.showModal(), []);

  // Keeps the screen on during the fight, where the phone allows it.
  const fighting = !!run && !over;
  useEffect(() => {
    if (!fighting) return;
    let lock: WakeLockSentinel | undefined;
    let ended = false;
    const keepOn = async () => {
      if (document.hidden) return;
      lock = await navigator.wakeLock?.request("screen").catch(() => undefined);
      if (ended) void lock?.release();
    };
    void keepOn();
    document.addEventListener("visibilitychange", keepOn);
    return () => {
      ended = true;
      void lock?.release();
      document.removeEventListener("visibilitychange", keepOn);
    };
  }, [fighting]);

  function attack(r: Run) {
    const s = r.steps[r.at];
    const m = moveOf(s.move);
    const next = strike(r, Date.now());
    const big = next.phase === "won" || next.at !== r.at;
    const power = hero.progress.stats[statFor(m.slot)];
    const set = { amount: s.amount, kg: m.load && s.kg };
    const record = canRecord(s.move) && !s.warmup && isRecord(set, feats.best[s.move]) && r.log[r.at].every((amount, i) => beats(set, { amount, kg: r.kgs?.[r.at]?.[i] }));
    setTypedKg(undefined);
    setBlow((b) => ({ n: b.n + 1, record, damage: Math.round((m.unit === "secs" ? s.amount / 3 : s.amount) * power * (1 + ((m.load && s.kg) || 0) / 20) * (big ? 1.5 : 1)), big }));
    setNow(Date.now());
    setHelp(false);
    save(next);
    play("hit");
    if (next.phase === "won") setTimeout(() => play("win"), 500);
  }

  // Runs the timers from the clock, so they stay right while the app is in the background.
  const beeped = useRef(0);
  useEffect(() => {
    if (!run || !timed) return;
    const tick = () => {
      const time = Date.now();
      setNow(time);
      const secs = Math.ceil((run.until - time) / 1000);
      if (secs > 0 && secs <= 3 && beeped.current !== secs) play("tick");
      beeped.current = secs;
      if (time < run.until) return;
      if (run.phase === "hold") attack(run);
      else {
        save(stopTimer(run));
        play("go");
      }
    };
    const timer = setInterval(tick, 200);
    return () => clearInterval(timer);
  });

  // The blow itself: dash, recoil and shake.
  useEffect(() => {
    if (!blow.n || !fullEffects()) return;
    hunter.current?.animate([{ transform: "none" }, { transform: "translate(5.5rem,-3.5rem) rotate(10deg) scale(0.9)", offset: 0.3, easing: "ease-in" }, { transform: "none" }], { duration: 620, easing: "cubic-bezier(.3,0,.1,1)" });
    beast.current?.animate([{ transform: "none", filter: "none" }, { transform: "none", filter: "brightness(2.6)", offset: 0.28 }, { transform: "translate(1rem,-.6rem) rotate(3deg) scale(0.94)", filter: "brightness(1.4)", offset: 0.4 }, { transform: "none", filter: "none" }], { duration: 760, easing: "ease-out" });
    const far = blow.big ? 9 : 5;
    scene.current?.animate([0, far, -far, far / 2, -far / 2, 0].map((x, i) => ({ transform: `translate(${x}px,${i % 2 ? -x / 2 : x / 2}px)` })), { duration: 380, delay: 170 });
  }, [blow]);

  function close() {
    setLeaving(true);
    setTimeout(() => ref.current?.close(), 240);
  }

  const lastLoad = (id: Plan["steps"][number]["move"]) => (feats.load?.[id] ? { kg: feats.load[id] } : {});
  function setKg(text: string) {
    if (!run) return;
    setTypedKg(text);
    save(changeStep(run, { kg: parseLoad(text) ?? undefined }));
  }

  function begin() {
    wakeSound();
    setError("");
    // Each dumbbell move starts from the weight used last time.
    save(startRun({ ...plan, steps: plan.steps.map((s) => ({ ...s, ...lastLoad(s.move) })) }, day, Date.now()));
  }

  function swap() {
    if (!run || !step || !move) return;
    const choices = choicesFor(move.slot, hero.profile, feats.next).filter((id) => id === step.move || !run.steps.some((s) => s.move === id));
    const next = choices[(choices.indexOf(step.move) + 1) % choices.length];
    const { amount } = aimFor(next, hero.profile.experience, feats.next ?? {}, day);
    setTypedKg(undefined);
    save(changeStep(run, { move: next, amount, kg: undefined, was: undefined, fresh: undefined, aim: step.aim && { sets: step.sets, amount }, ...lastLoad(next) }));
  }
  const canSwap = !!run && !!step && !!move && !step.warmup && !run.log[run.at].length
    && choicesFor(move.slot, hero.profile, feats.next).some((id) => !run.steps.some((s) => s.move === id));

  async function claim() {
    if (!run) return;
    setBusy(true);
    setError("");
    try {
      await saveWorkout({ ...resultOf(run), ...(feel && { feel }) });
      save(null);
      close();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  const best = step && !step.warmup && canRecord(step.move) ? feats.best[step.move] : undefined;
  // Nobody with a health condition is pushed to do more.
  const beating = !!step && isRecord({ amount: step.amount, kg: move?.load && step.kg }, best) && !hero.profile.healthFlags.length;
  const kgText = typedKg ?? step?.kg?.toString() ?? "";
  const badKg = !!move?.load && !!kgText.trim() && parseLoad(kgText) === null;
  const nudgeKg = (by: number) => setKg(String(Math.min(KG_LIMITS.max, Math.max(KG_LIMITS.min, Math.round(((step?.kg ?? 1) + by) * 10) / 10))));
  const records = run?.phase === "won" ? newRecords(feats, resultOf(run)) : [];
  const careful = hero.profile.healthFlags.length > 0;
  const graded = run?.phase === "won" && run.steps.some((s, i) => s.aim && run.log[i].length);
  const growth = graded ? growthOf(feats, { ...resultOf(run), feel }, day, hero.profile) : undefined;
  const nextKg = !careful && move?.load && step?.kg && step.kg === feats.load?.[step.move] && (step.aim?.amount ?? 0) >= HEAVIER.at ? heavier(step.kg) : 0;
  const hurt = strainsIn(hero.profile.injuries);
  const nudge = move?.unit === "secs" ? 5 : 1;
  const secsLeft = Math.ceil(left / 1000);
  const readying = run?.phase === "hold" && step && left > step.amount * 1000;

  return (
    <dialog ref={ref} onClose={onClose} onCancel={(e) => { e.preventDefault(); close(); }} aria-labelledby="gate-title" className={`sheet gate ${leaving ? "sheet-leaving" : ""}`} style={{ "--tone": TONES[monster] } as React.CSSProperties}>
      <div className="mx-auto flex min-h-full max-w-xl flex-col px-4">
        <div className="sheet-head">
          <h2 id="gate-title" className="min-w-0 flex-1 font-display text-2xl leading-tight font-semibold">{MONSTERS[monster].name}</h2>
          <button type="button" className="sheet-nav" aria-label="Sound" aria-pressed={sound} onClick={() => { wakeSound(); setSound(!sound); setSoundOn(!sound); }}><Icon name={sound ? "sound" : "mute"} /></button>
          <button type="button" className="sheet-nav" aria-label="Close" onClick={close}><Icon name="close" /></button>
        </div>

        <div ref={scene} className="gate-scene" data-phase={run?.phase ?? "enter"}>
          <Dungeon id={monster} className="absolute inset-0" />
          <div className="gate-beast"><div ref={beast}><Monster id={monster} className="w-full" /></div></div>
          <Embers count={run?.phase === "rest" ? 46 : 26} burst={blow.n} from={[0.5, 0.42]} color={TONES[monster]} className="absolute inset-0 size-full" />
          <div ref={hunter} className="gate-hunter"><HunterBack className="w-full" /></div>
          {blow.n > 0 && (
            <div key={blow.n} aria-hidden>
              <svg viewBox="0 0 300 300" className="gate-slash">
                <path pathLength="1" d="M28 250C96 214 214 120 276 36 226 142 128 238 28 250Z" />
                {blow.big && <path pathLength="1" d="M276 250C208 214 90 120 28 36 78 142 176 238 276 250Z" />}
              </svg>
              <i className="speed-lines" />
              <p className={`gate-damage ${blow.big ? "text-gold" : ""}`}>{blow.damage}{blow.record && <span className="gate-record">New record!</span>}</p>
            </div>
          )}
          {run?.phase === "won" ? (
            <p role="status" className="gate-clear">Gate cleared</p>
          ) : (
            <div className="gate-health">
              <div className="flex justify-between font-display font-semibold"><span>Rank {rankFor(hero.progress.level)}</span><span className="tabular-nums">{Math.round(health * 100)}%</span></div>
              <div role="progressbar" aria-label="Guardian's health" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(health * 100)}><i style={{ transform: `scaleX(${health})` }} /><b style={{ transform: `scaleX(${health})` }} /></div>
            </div>
          )}
        </div>

        {!run && (
          <div className="space-y-4 pt-4">
            <p className="font-display text-xl leading-snug font-semibold">{MONSTERS[monster].line}</p>
            <p className="text-mist">About {plan.minutes} minutes. Every set you finish is a hit, so {plan.steps.reduce((n, s) => n + s.sets, 0)} hits bring it down.</p>
            <p className="gate-why"><Icon name="stats" className="mt-0.5 size-5 shrink-0 text-glow" /><span>{whyThisPlan(plan, hero.profile)}</span></p>
            {plan.kind === "train" && (
              <p className="text-base text-mist">
                {wasAway(feats.next ?? {}, day) ? "Welcome back. The numbers start a little lower after your break." : careful ? "The numbers never go up by themselves, because of your health condition." : "The numbers follow how your gates go. Finish a move twice in a row and it goes up a little."}
              </p>
            )}
            {!effects && (
              <p className="chat-note">
                Game effects are off, so the fight is calm. This follows your phone's Reduce Motion setting.
                <button type="button" className="text-link mt-1 block" onClick={() => setEffects(true)}>Turn on game effects</button>
              </p>
            )}
            <ul aria-label="Moves" className="divide-y divide-line border-y border-line">
              {plan.steps.map((s) => (
                <li key={s.move + s.warmup} className="flex items-center gap-3 py-2">
                  <MoveFigure move={s.move} className="w-20 shrink-0" />
                  <span className="min-w-0 flex-1 font-medium">{s.warmup ? "Warm-up march" : moveOf(s.move).name}{s.fresh ? <span className="block text-base text-gold">New move</span> : s.was && s.was !== s.amount ? <span className={`block text-base ${s.amount > s.was ? "text-gold" : "text-mist"}`}>{s.amount > s.was ? "Up" : "Down"} from {s.was}</span> : null}</span>
                  <span className="text-right text-mist tabular-nums">{s.sets} × {s.amount}{moveOf(s.move).unit === "secs" ? " s" : ""}{moveOf(s.move).load && feats.load?.[s.move] && <span className="block text-base">{feats.load[s.move]} kg</span>}</span>
                </li>
              ))}
            </ul>
            {hero.profile.healthFlags.length > 0 && <p className="chat-note">You told us about a health condition, so this gate only has easy moves. Ask your doctor before you start.</p>}
            {hero.profile.injuries && (
              <p className="text-base text-mist">
                {hurt.length ? `Moves that load your ${hurt.join(", ")} are left out, because of what you wrote in your profile.` : "FitQuest couldn't tell which moves your injury note rules out, so check each one. You can swap or skip any move."}
              </p>
            )}
            <p className="text-base text-mist">Stop if you feel sharp pain, chest pain or dizziness. Half the sets is enough to win.</p>
            <div className="gate-enter"><button type="button" className="btn btn-primary gate-go w-full" onClick={begin}>Enter the gate</button></div>
          </div>
        )}

        {run && step && move && run.phase !== "rest" && !over && (
          <div key={`${run.at}`} className="step-on space-y-3 pt-4">
            <div className="flex items-center gap-3">
              <MoveFigure move={step.move} className="w-[44%] max-w-52 shrink-0" />
              <div className="min-w-0 flex-1">
                <h3 className="font-display text-2xl leading-tight font-semibold">{step.warmup ? "Warm-up march" : move.name}</h3>
                <p className="text-mist">Set {run.log[run.at].length + 1} of {step.sets}, move {run.at + 1} of {run.steps.length}</p>
                <p role="timer" className="mt-1 font-display text-5xl leading-none font-bold tabular-nums">
                  {run.phase === "hold" ? (readying ? Math.min(READY_MS / 1000, Math.ceil((left - step.amount * 1000) / 1000)) : secsLeft) : step.amount}
                  <span className="ml-1.5 text-lg font-medium text-mist">{readying ? "get ready" : unit(step.move)}</span>
                </p>
                {best && <p className={`flex items-center gap-1.5 text-base ${beating ? "text-gold" : "text-mist"}`}><Icon name="record" className="size-4" />{beating ? best.kg ? `Beats ${markText(best)}` : `Beats your best of ${markText(best)}` : `Your best: ${markText(best)}`}</p>}
                {move.eachSide && <p className="text-base text-mist">{move.unit === "secs" ? "Switch sides halfway" : "On each side"}</p>}
              </div>
            </div>
            {move.load && (
              <div className="kg-row">
                <div className="flex items-stretch gap-2">
                  <button type="button" className="btn w-14 px-0!" aria-label="1 kg lighter" disabled={!step.kg || step.kg <= KG_LIMITS.min} onClick={() => nudgeKg(-1)}><Icon name="minus" /></button>
                  <label className="relative min-w-0 flex-1">
                    <span className="sr-only">{move.load === "each" ? "Weight of each dumbbell in kg" : "Weight of the dumbbell in kg"}</span>
                    <input className="field h-full text-center font-display text-xl font-semibold tabular-nums" inputMode="decimal" autoComplete="off" enterKeyHint="done" placeholder="Add weight" value={kgText} aria-invalid={badKg} aria-describedby="kg-note" onChange={(e) => setKg(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />
                    {kgText && <span aria-hidden className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-mist">{move.load === "each" ? "kg each" : "kg"}</span>}
                  </label>
                  <button type="button" className="btn w-14 px-0!" aria-label="1 kg heavier" disabled={step.kg === KG_LIMITS.max} onClick={() => nudgeKg(1)}><Icon name="add" /></button>
                </div>
                <p id="kg-note" role="status" className={`mt-1 text-base empty:hidden ${badKg ? "text-alert" : bigJump(feats.load?.[step.move], step.kg) ? "text-gold" : "text-mist"}`}>
                  {badKg
                    ? `Enter a weight from ${KG_LIMITS.min} to ${KG_LIMITS.max} kg.`
                    : bigJump(feats.load?.[step.move], step.kg)
                      ? `A big jump from ${feats.load![step.move]} kg. Check the number, and go lighter if your form slips.`
                      : kgText ? "" : `${move.load === "each" ? "Each dumbbell, if" : "If"} you like. In lb? Divide by 2.2.`}
                </p>
              </div>
            )}
            {nextKg > 0 && run.phase === "set" && (
              <div className="chat-note">
                You're strong at {step.aim!.amount} reps. If you have a heavier dumbbell, try about {nextKg} kg with fewer reps.
                <button type="button" className="text-link mt-1 block" onClick={() => { setTypedKg(undefined); save(changeStep(run, { kg: nextKg, amount: HEAVIER.from })); }}>Use {nextKg} kg × {HEAVIER.from}</button>
              </div>
            )}
            {run.phase === "hold" ? (
              <button type="button" className="btn w-full" onClick={() => save(stopTimer(run))}>Stop the timer</button>
            ) : (
              <div className="flex gap-2">
                <button type="button" className="btn w-14 px-0!" aria-label={`Fewer ${unit(step.move)}`} disabled={step.amount <= nudge} onClick={() => save(changeStep(run, { amount: step.amount - nudge }))}><Icon name="minus" /></button>
                {move.unit === "secs"
                  ? <button type="button" className="btn btn-primary gate-go min-w-0 flex-1" onClick={() => { wakeSound(); setNow(Date.now()); save(hold(run, Date.now())); }}>Start</button>
                  : <button type="button" className="btn btn-primary gate-go min-w-0 flex-1" disabled={badKg} onClick={() => { wakeSound(); attack(run); }}>Done, strike!</button>}
                <button type="button" className="btn w-14 px-0!" aria-label={`More ${unit(step.move)}`} disabled={step.amount >= 300} onClick={() => save(changeStep(run, { amount: step.amount + nudge }))}><Icon name="add" /></button>
              </div>
            )}
            <div className="flex flex-wrap gap-x-5">
              <button type="button" className="text-link" aria-expanded={help} onClick={() => setHelp(!help)}>{help ? "Hide the steps" : "How to do it"}</button>
              {canSwap && run.phase === "set" && <button type="button" className="text-link" onClick={swap}>Swap move</button>}
              <button type="button" className="text-link" onClick={() => { setHelp(false); setTypedKg(undefined); save(skipMove(run, Date.now())); }}>Skip move</button>
              {canWin(run) && <button type="button" className="text-link" onClick={() => { play("win"); save(finishNow(run, Date.now())); }}>Finish now</button>}
            </div>
            {help && <ol className="list-decimal space-y-1 pl-6 marker:text-glow">{move.how.map((h) => <li key={h}>{h}</li>)}</ol>}
          </div>
        )}

        {run?.phase === "rest" && step && move && (
          <div className="step-on space-y-4 pt-4">
            <div className="flex items-center gap-4">
              <div className="gate-rest">
                <svg viewBox="0 0 120 120" aria-hidden fill="none">
                  <circle cx="60" cy="60" r="52" stroke="#1d3a5f" strokeWidth="8" />
                  <circle cx="60" cy="60" r="52" stroke="var(--tone)" strokeWidth="8" pathLength="100" strokeDasharray={`${Math.min(100, (left / (run.steps[run.at].rest * 1000)) * 100)} 100`} transform="rotate(-90 60 60)" />
                </svg>
                <span role="timer" className="font-display text-4xl font-bold tabular-nums">{secsLeft}</span>
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-display text-2xl leading-tight font-semibold">Charging mana</h3>
                <p className="text-mist">Breathe slowly. Next: {move.name.toLowerCase()}, {step.amount} {unit(step.move)}.</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="btn" onClick={() => save({ ...run, until: Math.max(Date.now(), run.until) + 15_000 })}>+15 seconds</button>
              <button type="button" className="btn btn-primary" onClick={() => save(stopTimer(run))}>I'm ready</button>
            </div>
          </div>
        )}

        {run?.phase === "won" && (
          <div className="gate-loot space-y-4 pt-4">
            <p className="text-center font-display text-xl font-semibold">{MONSTERS[monster].name} has fallen. You finished {setsDone(run)} {setsDone(run) === 1 ? "set" : "sets"}.</p>
            <ul className="grid grid-cols-2 gap-2 text-center">
              <li className="readout"><Icon name="stats" className="mx-auto size-8 text-glow" /><span className="font-display text-2xl font-bold">+{GATE_BONUS.xp} XP</span></li>
              <li className="readout"><Icon name="gold" className="mx-auto size-8 text-gold" /><span className="font-display text-2xl font-bold">+{GATE_BONUS.gold} gold</span></li>
            </ul>
            {records.length > 0 && (
              <ul aria-label="New records" className="space-y-2">
                {records.map((r) => (
                  <li key={r.id} className="record">
                    <Icon name="record" className="size-8 text-gold" />
                    <span className="min-w-0 flex-1"><span className="block font-medium">New record: {moveOf(r.id).name.toLowerCase()}</span><span className="block text-base text-mist">Your best was {markText(r.before)}</span></span>
                    <Mark id={r.id} amount={r.amount} kg={r.kg} />
                  </li>
                ))}
              </ul>
            )}
            {growth && (
              <div className="space-y-3">
                <h3 className="text-center font-display text-xl font-semibold">How did it feel?</h3>
                <div role="group" aria-label="How did it feel?" className="grid grid-cols-3 gap-2">
                  {(Object.keys(FEELS) as Feel[]).map((f) => <button key={f} type="button" className="kind min-h-12!" aria-pressed={feel === f} onClick={() => setFeel(feel === f ? undefined : f)}>{FEELS[f]}</button>)}
                </div>
                <div role="status" className="text-center">
                  {growth.changed.length + growth.opened.length > 0 ? (
                    <>
                      <p className="text-mist">Next time</p>
                      <ul>
                        {growth.changed.map((c) => <li key={c.id}>{moveOf(c.id).name}: <b className={`font-display tabular-nums ${c.to > c.from ? "text-gold" : ""}`}>{c.to}{moveOf(c.id).unit === "secs" ? " s" : ""}</b> <span className="text-mist">({c.to > c.from ? "up" : "down"} from {c.from})</span></li>)}
                        {growth.opened.map((id) => <li key={id} className="text-gold">New move: {moveOf(id).name.toLowerCase()}</li>)}
                      </ul>
                    </>
                  ) : <p className="text-mist">{careful ? "Same numbers next time. Tap Too hard if you'd like less." : growth.soon ? "Same numbers next time. Do them once more and they go up." : "Same numbers next time."}</p>}
                </div>
              </div>
            )}
            <p className="text-center text-mist">This also clears today's {plan.kind === "train" ? "training" : "stretching"} quest. Now walk slowly for 2 minutes and drink some water.</p>
            <ErrorText>{error}</ErrorText>
            <button type="button" className="btn btn-primary gate-go w-full" disabled={busy} onClick={claim}>{busy ? "Saving…" : "Claim reward"}</button>
          </div>
        )}

        {run?.phase === "short" && (
          <div className="space-y-4 pt-4">
            <h3 className="font-display text-2xl font-semibold">You made it out safely</h3>
            <p>Too many moves were skipped to clear this gate. That's fine if something hurt. You can still keep your streak with the easy quest on the Quests tab.</p>
            <button type="button" className="btn btn-primary w-full" onClick={() => save(null)}>Back to the start</button>
          </div>
        )}

        {run && !over && (
          <button type="button" className="text-link mt-auto pt-3 text-mist!" onClick={() => { if (sure) save(null); setSure(!sure); }}>{sure ? "Tap again to lose this fight" : "Start over"}</button>
        )}
      </div>
    </dialog>
  );
}
