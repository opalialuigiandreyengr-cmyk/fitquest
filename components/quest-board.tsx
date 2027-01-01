"use client";

import { useState } from "react";
import { STATS } from "@/lib/game";
import type { Hero } from "@/lib/hero";
import { CLEAR_BONUS, questsFor, type Quest, type QuestDay } from "@/lib/quests";
import { Icon } from "./icons";
import { ErrorText, Panel, PanelTitle } from "./ui";

export function QuestBoard({
  day, saved, hero, isDone, onToggle,
}: {
  day: string;
  saved: QuestDay | null;
  hero: Hero;
  isDone: (id: string) => boolean;
  onToggle: (id: string, done: boolean) => Promise<void>;
}) {
  const [busy, setBusy] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [news, setNews] = useState("");

  const quests = saved?.quests ?? questsFor(hero, day);
  const cleared = quests.filter((q) => isDone(q.id)).length;

  async function toggle(quest: Quest) {
    const done = !isDone(quest.id);
    setBusy((b) => [...b, quest.id]);
    setError("");
    setNews("");
    try {
      await onToggle(quest.id, done);
      if (done) setNews(`${quest.title}: cleared, +${quest.xp} XP.`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy((b) => b.filter((id) => id !== quest.id));
    }
  }

  return (
    <Panel lit className="space-y-4">
      <PanelTitle icon="quest" aside={<p className="text-mist tabular-nums">{cleared} of {quests.length} cleared</p>}>
        Daily quests
      </PanelTitle>

      <ul className="space-y-2">
        {quests.map((q) => {
          const done = isDone(q.id);
          return (
            <li key={q.id}>
              <label className="quest">
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={done}
                  disabled={busy.includes(q.id)}
                  onChange={() => toggle(q)}
                />
                <span className="quest-icon"><Icon name={q.id} className="size-7" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium text-balance">{q.title}</span>
                  <span className="block text-base leading-snug text-mist">{q.hint}</span>
                  <span className="mt-1 flex items-center gap-1.5 text-base leading-snug text-mist">
                    <span className="mr-2 font-medium text-glow">+{q.xp} XP</span>
                    <Icon name={q.stat} className="size-4" />{STATS[q.stat]}
                  </span>
                </span>
                <svg viewBox="0 0 24 24" aria-hidden className="quest-mark">
                  <path d="M12 1.5 22.5 12 12 22.5 1.5 12Z" />
                  {done && <path className="tick" d="m7.5 12.2 3 3 6-6.2" />}
                </svg>
              </label>
            </li>
          );
        })}
      </ul>

      <p className={`flex gap-2.5 ${cleared === quests.length ? "text-gold" : "text-mist"}`}>
        <Icon name="gold" className="size-6 text-gold" />
        {cleared === quests.length
          ? `All clear! You earned the bonus: +${CLEAR_BONUS.xp} XP and ${CLEAR_BONUS.gold} gold.`
          : `Clear all ${quests.length} for a bonus of +${CLEAR_BONUS.xp} XP and ${CLEAR_BONUS.gold} gold.`}
      </p>
      <p className="text-base text-mist">Tapped by mistake? Tap again to undo. New quests arrive at midnight, Philippine time.</p>
      <p role="status" className="sr-only">{news}</p>
      <ErrorText>{error}</ErrorText>
    </Panel>
  );
}
