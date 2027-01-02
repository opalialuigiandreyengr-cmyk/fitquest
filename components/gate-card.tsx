"use client";

import { useMemo, useState } from "react";
import { MONSTERS, planFor } from "@/lib/workout";
import { Dungeon } from "./art/dungeon";
import { Embers } from "./art/embers";
import { Monster } from "./art/monsters";
import { useGame } from "./game";
import { GateBattle, TONES } from "./gate-battle";
import { setsLeft, useRun } from "./gate-run";
import { Icon } from "./icons";

/** Today's workout, waiting behind a gate. */
export function GateCard() {
  const { uid, day, hero, saved } = useGame();
  const grown = hero.feats?.next;
  const rest = !!saved?.rest;
  const plan = useMemo(() => planFor(hero.profile, day, grown, rest), [hero.profile, day, grown, rest]);
  const [kept, save] = useRun(uid, day);
  // A fight that was started before choosing to rest waits until training is back.
  const run = kept && (kept.monster === "wisp") === (plan.kind === "recover") ? kept : null;
  // Counts up each time it opens and turns negative when closed. A late "closed" from the last window can't shut a new one.
  const [open, setOpen] = useState(0);

  if (saved === undefined) return <div className="gate-card bone" />;
  // Every move can be ruled out by injuries. The daily quest is still there.
  if (!plan.steps.length) return null;

  const done = saved?.workout;
  const monster = run?.monster ?? plan.monster;
  return (
    <>
      <section aria-labelledby="gate-card" className={`gate-card ${done ? "gate-card-done" : ""}`} style={{ "--tone": TONES[monster] } as React.CSSProperties}>
        <Dungeon id={monster} className="absolute inset-0" />
        {!done && <div className="gate-card-beast"><Monster id={monster} className="w-full" /></div>}
        <Embers count={done ? 8 : 20} className="absolute inset-0 size-full" />
        <div className="gate-card-text">
          <p className="font-medium" style={{ color: TONES[monster] }}>{plan.kind === "train" ? "Today's gate" : "Rest day gate"}</p>
          <h2 id="gate-card" className="font-display text-2xl leading-tight font-bold">{done ? "Gate cleared" : MONSTERS[monster].name}</h2>
          <p className="text-mist">{done ? `${done.minutes} ${done.minutes === 1 ? "minute" : "minutes"}, well fought` : run ? `${setsLeft(run)} hits left` : `${plan.minutes} min, ${plan.steps.length} moves`}</p>
          {done
            ? <p className="mt-3 flex items-center gap-2 text-gold"><Icon name="check" className="size-5" />New gate at midnight</p>
            : <button type="button" className="btn btn-primary gate-go mt-3" onClick={() => setOpen((n) => Math.abs(n) + 1)}>{run ? "Continue" : "Enter"}</button>}
        </div>
      </section>
      {open > 0 && <GateBattle key={open} plan={plan} run={run} save={save} onClose={() => setOpen((n) => (n === open ? -n : n))} />}
    </>
  );
}
