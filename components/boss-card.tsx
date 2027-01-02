"use client";

import { useEffect, useRef, useState } from "react";
import { BOSSES, bossOf, bossOn, damageOn, hpLeft, isBeaten, maxHp, waiting, weekOf, type BossId } from "@/lib/boss";
import { useEffects } from "@/lib/effects";
import { MINIMUM } from "@/lib/streak";
import { Dungeon } from "./art/dungeon";
import { Monster } from "./art/monsters";
import { BossFight } from "./boss-fight";
import { useGame } from "./game";
import { Icon } from "./icons";

export const BOSS_TONES: Record<BossId, string> = { dragon: "#ff9a3d", moth: "#ff7ac8", toad: "#7be05a", tortoise: "#4fe8cf" };
const QUESTS = ["train", "recover", "steps", "protein", "water", "sleep"];

/** The fight now, including taps still on their way to the server. */
export function useBoss() {
  const { day, hero, saved, isDone } = useGame();
  const log = bossOn(hero.boss, day);
  const id = bossOf(log.now.week);
  const today = damageOn(id, { done: (saved?.quests.map((q) => q.id) ?? QUESTS).filter(isDone), minimum: isDone(MINIMUM.id), workout: saved?.workout });
  return { id, today, log: { ...log, now: { ...log.now, hits: { ...log.now.hits, [day]: today } } } };
}

export const daysLeftText = (day: string) => {
  const left = 6 - Math.round((Date.parse(day) - Date.parse(weekOf(day))) / 86_400_000);
  return left ? `${left + 1} days left` : "Last day";
};

/** The week's boss. Clearing daily quests hits it. */
export function BossCard() {
  const { day, saved } = useGame();
  const { id, today, log } = useBoss();
  const effects = useEffects();
  // Counts up each time it opens and turns negative when closed. A late "closed" from the last window can't shut a new one.
  const [open, setOpen] = useState(0);
  const [blow, setBlow] = useState({ n: 0, damage: 0 });
  const before = useRef<number | undefined>(undefined);
  const beast = useRef<HTMLSpanElement>(null);
  const ready = saved !== undefined;

  useEffect(() => {
    if (!ready) return;
    const was = before.current;
    before.current = today;
    if (was === undefined || today <= was) return;
    setBlow((b) => ({ n: b.n + 1, damage: today - was }));
    if (effects) {
      beast.current?.animate(
        [{}, { transform: "translateX(0.9rem) rotate(3deg)", filter: "brightness(2.6) saturate(0.3)", offset: 0.15 }, { transform: "translateX(-0.4rem)", offset: 0.5 }, {}],
        { duration: 420, easing: "ease-out" },
      );
    }
  }, [today, ready, effects]);

  if (!ready) return <div className="gate-card boss-card bone" />;

  const [reward] = waiting(log);
  const shown = reward ?? id;
  const beaten = !!reward || isBeaten(log.now);
  const hp = hpLeft(log.now), full = maxHp(log.now);
  return (
    <>
      <button type="button" className="gate-card boss-card" style={{ "--tone": BOSS_TONES[shown] } as React.CSSProperties} onClick={() => setOpen((n) => Math.abs(n) + 1)}>
        <Dungeon id={shown} className="absolute inset-0" />
        <span ref={beast} className={`gate-card-beast ${beaten ? "opacity-35 grayscale" : ""}`}><Monster id={shown} className="w-full" /></span>
        {effects && blow.n > 0 && <span key={blow.n} aria-hidden className="boss-hit">{blow.damage}</span>}
        <span className="gate-card-text">
          <span className="font-medium" style={{ color: BOSS_TONES[shown] }}>{beaten ? "Boss defeated" : `Weekly boss, ${daysLeftText(day).toLowerCase()}`}</span>
          <span className="font-display text-2xl leading-tight font-bold">{BOSSES[shown].name}</span>
          {reward ? <span className="btn btn-primary gate-go mt-3">Claim reward</span>
            : beaten ? <span className="mt-2 flex items-center gap-2 text-gold"><Icon name="check" className="size-5" />New boss on Monday</span>
            : <>
                <span className="text-mist">Weak to {BOSSES[id].weak}</span>
                <span className="mt-2 flex w-full items-center gap-3">
                  <span className="boss-bar flex-1"><i style={{ transform: `scaleX(${hp / full})` }} /><b style={{ transform: `scaleX(${hp / full})` }} /></span>
                  <span className="font-display font-semibold tabular-nums">{hp} HP</span>
                </span>
              </>}
        </span>
      </button>
      {open > 0 && <BossFight key={open} onClose={() => setOpen((n) => (n === open ? -n : n))} />}
    </>
  );
}
