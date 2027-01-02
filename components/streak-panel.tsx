"use client";

import { useState } from "react";
import type { Hero } from "@/lib/hero";
import type { Quest, QuestDay } from "@/lib/quests";
import { COMEBACK, DAY_GOAL, dayCounts, hasComeback, MAX_SHIELDS, MINIMUM, SHIELD_EVERY, streakNow, streakOn } from "@/lib/streak";
import { StreakFlame } from "./art/streak-flame";
import { useGame } from "./game";
import { Icon } from "./icons";
import { ErrorText, Panel } from "./ui";

const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

/** Includes taps that are still on their way to the server. */
function tally(saved: QuestDay | null, isDone: (id: string) => boolean) {
  const ids = saved?.quests.map((q) => q.id) ?? QUEST_IDS;
  const cleared = ids.filter(isDone).length;
  return { cleared, counted: dayCounts({ done: Array(cleared), minimum: isDone(MINIMUM.id) }) };
}
// Before the first save of the day there is no list yet, but a tap already counts.
const QUEST_IDS: Quest["id"][] = ["train", "recover", "steps", "protein", "water", "sleep"];

/** The streak with today in it, including taps still being saved. */
export const streakToday = (hero: Hero, day: string, saved: QuestDay | null, isDone: (id: string) => boolean) =>
  streakNow({ ...streakOn(hero.streak, day), counted: tally(saved, isDone).counted });

/** The streak and its shields. */
export function StreakPanel() {
  const { day, hero, saved, isDone } = useGame();

  // The quest board shows the loading state.
  if (saved === undefined) return null;

  const { cleared, counted } = tally(saved, isDone);
  const start = streakOn(hero.streak, day);
  const now = streakToday(hero, day, saved, isDone);
  const left = DAY_GOAL - cleared;
  const toward = now.count % SHIELD_EVERY || (counted && now.count ? SHIELD_EVERY : 0);
  const comeback = hasComeback(start);

  const status = counted
    ? comeback ? `Comeback complete! +${COMEBACK.xp} XP and ${COMEBACK.gold} gold.` : "Today counts. Rest easy."
    : start.count ? `Clear ${left} more ${left === 1 ? "quest" : "quests"} today to keep it.`
    : `Clear ${left} more ${left === 1 ? "quest" : "quests"} to start a streak.`;

  return (
    <Panel className="space-y-4">
      <div className="flex items-center gap-4">
        <StreakFlame count={now.count} lit={counted} className="w-24 shrink-0" />
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-xl leading-tight font-semibold">{now.count ? `${days(now.count)} in a row` : "Your streak"}</h2>
          <p role="status" className={`leading-snug ${counted ? "text-gold" : ""}`}>{status}</p>
          {now.best > now.count && <p className="text-base text-mist">Best: {days(now.best)}</p>}
        </div>
      </div>

      {start.used > 0 && (
        <p className="flex gap-2.5 text-glow"><Icon name="shield" className="size-6 shrink-0" />{start.used === 1 ? "A shield covered the day you missed" : `${start.used} shields covered the days you missed`}. Your streak is safe.</p>
      )}
      {comeback && !counted && (
        <div className="readout">
          <p className="font-medium text-gold">Comeback quest: +{COMEBACK.xp} XP and {COMEBACK.gold} gold</p>
          <p className="text-base leading-snug text-mist">Your {start.lost}-day streak ended, but you kept every level. Make today count to come back.</p>
        </div>
      )}

      <div>
        <div className="flex items-center gap-3">
          <div role="img" aria-label={`${toward} of ${SHIELD_EVERY} days toward a shield`} className="flex flex-1 gap-1">
            {Array.from({ length: SHIELD_EVERY }, (_, i) => <span key={i} className={`streak-pip ${i < toward ? "streak-pip-on" : ""}`} />)}
          </div>
          <div role="img" aria-label={`${now.shields} of ${MAX_SHIELDS} shields`} className="flex gap-1">
            {Array.from({ length: MAX_SHIELDS }, (_, i) => <Icon key={i} name="shield" className={`size-7 ${i < now.shields ? "text-gold" : "text-mist opacity-40"}`} />)}
          </div>
        </div>
        <p className="mt-1.5 text-base leading-snug text-mist">Every {SHIELD_EVERY} days earns a shield. It covers a missed day by itself.</p>
      </div>

    </Panel>
  );
}

/** The easy quest that saves a hard day. Hidden once the daily quests already made it count. */
export function MinimumQuest() {
  const { saved, isDone, toggleQuest } = useGame();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (saved === undefined) return null;
  const minimum = isDone(MINIMUM.id);
  if (tally(saved, isDone).counted && !minimum) return null;

  async function toggle() {
    setBusy(true);
    setError("");
    try {
      await toggleQuest(MINIMUM.id, !minimum);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel className="space-y-2">
      <h2 className="font-display text-xl leading-tight font-semibold">Hard day?</h2>
      <p className="text-mist">This one alone makes today count.</p>
      <label className="quest">
        <input type="checkbox" className="sr-only" checked={minimum} disabled={busy} onChange={toggle} />
        <span className="quest-icon"><Icon name="minimum" className="size-7" /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium text-balance">{MINIMUM.title}</span>
          <span className="block text-base leading-snug text-mist">{MINIMUM.hint}</span>
          <span className="mt-1 block text-base leading-snug font-medium text-glow">+{MINIMUM.xp} XP</span>
        </span>
        <svg viewBox="0 0 24 24" aria-hidden className="quest-mark">
          <path d="M12 1.5 22.5 12 12 22.5 1.5 12Z" />
          {minimum && <path className="tick" d="m7.5 12.2 3 3 6-6.2" />}
        </svg>
      </label>
      {!minimum && <p className="text-base text-mist">Sick or hurt? Rest instead. Your health comes before a streak.</p>}
      <ErrorText>{error}</ErrorText>
    </Panel>
  );
}
