"use client";

import { useEffect, useRef, useState } from "react";
import { BOSS_IDS, BOSS_REWARD, BOSSES, bossOf, daysOfWeek, hpLeft, isBeaten, isFullWeek, maxHp, waiting, type BossId } from "@/lib/boss";
import { play, wakeSound } from "@/lib/sound";
import { Dungeon, HunterBack } from "./art/dungeon";
import { Embers } from "./art/embers";
import { guardianPicture, Monster } from "./art/monsters";
import { BOSS_TONES, daysLeftText, useBoss } from "./boss-card";
import { useGame } from "./game";
import { Icon } from "./icons";
import { ErrorText } from "./ui";

const LETTERS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** The boss up close: its health, how each day hurt it, the reward, and every boss beaten so far. */
export function BossFight({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { day, hero, claimBoss } = useGame();
  const { log } = useBoss();
  const [leaving, setLeaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Stays on the boss just claimed, so the win can be enjoyed.
  const [won, setWon] = useState<BossId>();
  useEffect(() => ref.current?.showModal(), []);

  const [reward] = waiting(log);
  const now = bossOf(log.now.week);
  const id = won ?? reward ?? now;
  const boss = BOSSES[id];
  const over = !!won || !!reward || isBeaten(log.now);
  const hp = hpLeft(log.now), full = maxHp(log.now);
  const week = daysOfWeek(log.now.week);
  const most = Math.max(40, ...Object.values(log.now.hits));

  function close() {
    setLeaving(true);
    setTimeout(() => ref.current?.close(), matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 220);
  }
  async function claim() {
    wakeSound();
    setBusy(true);
    setError("");
    try {
      await claimBoss();
      setWon(reward);
      play("win");
      ref.current?.scrollTo({ top: 0 });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog ref={ref} onClose={onClose} onCancel={(e) => { e.preventDefault(); close(); }} aria-labelledby="boss-title" className={`sheet gate ${leaving ? "sheet-leaving" : ""}`} style={{ "--tone": BOSS_TONES[id] } as React.CSSProperties}>
      <div className="mx-auto flex min-h-full max-w-xl flex-col px-4">
        <div className="sheet-head">
          <h2 id="boss-title" className="min-w-0 flex-1 font-display text-2xl leading-tight font-semibold">{boss.name}</h2>
          <button type="button" className="sheet-nav" aria-label="Close" onClick={close}><Icon name="close" /></button>
        </div>

        <div className="gate-scene" style={{ flex: "none" }} data-phase={won ? "won" : over ? "beaten" : "enter"}>
          <Dungeon id={id} className="absolute inset-0" />
          <div className="gate-beast"><Monster id={id} className="w-full" /></div>
          <Embers count={won ? 46 : 26} burst={won ? 1 : 0} from={[0.5, 0.42]} color={BOSS_TONES[id]} className="absolute inset-0 size-full" />
          <div className="gate-hunter"><HunterBack className="w-full" /></div>
          {won ? <p role="status" className="gate-clear">Boss defeated</p> : (
            <div className="gate-health">
              <div className="flex justify-between font-display font-semibold"><span>{over ? "Defeated" : daysLeftText(day)}</span><span className="tabular-nums">{over ? 0 : hp} HP</span></div>
              <div role="progressbar" aria-label="Boss health" aria-valuemin={0} aria-valuemax={full} aria-valuenow={over ? 0 : hp}><i style={{ transform: `scaleX(${over ? 0 : hp / full})` }} /><b style={{ transform: `scaleX(${over ? 0 : hp / full})` }} /></div>
            </div>
          )}
        </div>

        {won || reward ? (
          <div key={won ? "won" : "reward"} className={`space-y-4 pt-4 ${won ? "gate-loot" : ""}`}>
            <p className="text-center font-display text-xl font-semibold text-balance">{won ? "One more trophy for your wall." : `Your habits brought ${boss.name} down.`}</p>
            <ul className="grid grid-cols-2 gap-2 text-center">
              <li className="readout"><Icon name="stats" className="mx-auto size-8 text-glow" /><span className="font-display text-2xl font-bold">+{BOSS_REWARD.xp} XP</span></li>
              <li className="readout"><Icon name="gold" className="mx-auto size-8 text-gold" /><span className="font-display text-2xl font-bold">+{BOSS_REWARD.gold} gold</span></li>
            </ul>
            <ErrorText>{error}</ErrorText>
            {won ? <button type="button" className="btn btn-primary w-full" onClick={close}>Done</button>
              : <button type="button" className="btn btn-primary gate-go w-full" disabled={busy} onClick={claim}>{busy ? "Saving…" : "Claim reward"}</button>}
          </div>
        ) : (
          <div className="space-y-4 pt-4">
            <p className="font-display text-xl leading-snug font-semibold text-balance">{boss.line}</p>
            {log.escaped && !over && <p className="chat-note">{BOSSES[log.escaped].name} got away last week. You lost nothing, and it comes back in a few weeks.</p>}
            <ul className="space-y-2">
              <li className="flex gap-3"><Icon name="quest" className="size-6 shrink-0 text-glow" /><span>Each daily quest you clear hits for 10.</span></li>
              <li className="flex gap-3"><Icon name={boss.weak} className="size-6 shrink-0 text-gold" /><span><strong className="font-medium text-gold">Weak spot:</strong> {boss.tip} hits for 20.</span></li>
              <li className="flex gap-3"><Icon name="train" className="size-6 shrink-0 text-glow" /><span>Clearing today's gate adds 10 more.</span></li>
            </ul>
            <div>
              <h3 className="mb-2 font-display text-lg font-semibold">Damage this week</h3>
              <ol className="grid grid-cols-7 gap-1.5">
                {week.map((d, i) => {
                  const hit = log.now.hits[d] ?? 0;
                  return (
                    <li key={d} className="boss-day" data-today={d === day || undefined}>
                      <span aria-hidden><i style={{ height: `${(hit / most) * 100}%` }} /></span>
                      <span className="text-base leading-tight"><span className="block text-mist">{LETTERS[i]}</span><span className="tabular-nums">{d > day || d < log.now.from ? <span className="text-mist">–</span> : hit}</span></span>
                    </li>
                  );
                })}
              </ol>
            </div>
            <p className="text-mist">{over ? "A new boss arrives on Monday." : `Beat it by Sunday night for ${BOSS_REWARD.xp} XP and ${BOSS_REWARD.gold} gold.${isFullWeek(log.now) ? " You can take a day off and still win." : ""}`}</p>
          </div>
        )}

        <div className="mt-6 border-t-2 border-line pt-4 pb-2">
          <h3 className="mb-2 font-display text-lg font-semibold">Trophies</h3>
          <ul className="grid grid-cols-4 gap-2">
            {BOSS_IDS.map((b) => {
              const count = hero.boss?.trophies?.[b] ?? 0;
              return (
                <li key={b} style={{ "--tone": BOSS_TONES[b] } as React.CSSProperties}>
                  <div className="trophy" data-locked={!count || undefined}><img src={guardianPicture(b)} alt="" />{count > 0 && <b>×{count}</b>}</div>
                  <p className="mt-1 text-center text-base leading-tight">{count ? BOSSES[b].name : b === now ? "This week" : "Not met yet"}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </dialog>
  );
}
