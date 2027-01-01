"use client";

import { doc, onSnapshot } from "firebase/firestore";
import { useEffect, useRef, useState } from "react";
import { api, firebase } from "@/lib/client";
import { today } from "@/lib/date";
import { rankFor, STATS } from "@/lib/game";
import type { Hero } from "@/lib/hero";
import { CLEAR_BONUS, questsFor, type Quest, type QuestDay } from "@/lib/quests";
import { ErrorText, Panel } from "./ui";

/** Today's date in the Philippines, kept current while the app stays open. */
function useToday() {
  const [day, setDay] = useState(() => today());
  useEffect(() => {
    const check = () => setDay(today());
    const timer = setInterval(check, 30_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  return day;
}

export function QuestBoard({ uid, hero }: { uid: string; hero: Hero }) {
  const day = useToday();
  const [saved, setSaved] = useState<{ day: string; data: QuestDay | null }>();
  const [pending, setPending] = useState<Record<string, boolean>>({});
  const [error, setError] = useState("");
  const [news, setNews] = useState("");
  const [newLevel, setNewLevel] = useState<number>();

  useEffect(
    () =>
      onSnapshot(
        doc(firebase().db, "users", uid, "days", day),
        (snap) => setSaved({ day, data: (snap.data() as QuestDay | undefined) ?? null }),
        () => setError("Today's quests couldn't be loaded. Reopen the app to try again."),
      ),
    [uid, day],
  );

  if (saved?.day !== day) {
    return <Panel><p role="status" className="text-mist">{error || "Loading today's quests…"}</p></Panel>;
  }

  const quests = saved.data?.quests ?? questsFor(hero, day);
  const isDone = (id: string) => pending[id] ?? saved.data?.done.includes(id) ?? false;
  const cleared = quests.filter((q) => isDone(q.id)).length;

  async function toggle(quest: Quest) {
    const done = !isDone(quest.id);
    setPending((p) => ({ ...p, [quest.id]: done }));
    setError("");
    setNews("");
    try {
      const result = await api<{ level: number; leveledUp: boolean }>("/api/quests", {
        method: "POST",
        body: { day, id: quest.id, done },
      });
      if (done) setNews(`${quest.title}: cleared, +${quest.xp} XP.`);
      if (result.leveledUp) setNewLevel(result.level);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPending(({ [quest.id]: _, ...rest }) => rest);
    }
  }

  return (
    <Panel lit className="space-y-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-display text-xl font-semibold">Daily quests</h2>
        <p className="text-mist tabular-nums">{cleared} of {quests.length} cleared</p>
      </div>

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
                  disabled={q.id in pending}
                  onChange={() => toggle(q)}
                />
                <svg viewBox="0 0 24 24" aria-hidden className="quest-mark">
                  <path d="M12 1.5 22.5 12 12 22.5 1.5 12Z" />
                  {done && <path className="tick" d="m7.5 12.2 3 3 6-6.2" />}
                </svg>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{q.title}</span>
                  <span className="block text-base leading-snug text-mist">{q.hint}</span>
                </span>
                <span className="shrink-0 text-right text-base leading-snug">
                  <span className="block font-medium text-glow">+{q.xp} XP</span>
                  <span className="block text-mist">{STATS[q.stat]}</span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>

      <p className={cleared === quests.length ? "text-gold" : "text-mist"}>
        {cleared === quests.length
          ? `All clear! You earned the bonus: +${CLEAR_BONUS.xp} XP and ${CLEAR_BONUS.gold} gold.`
          : `Clear all ${quests.length} for a bonus of +${CLEAR_BONUS.xp} XP and ${CLEAR_BONUS.gold} gold.`}
      </p>
      <p className="text-base text-mist">Tapped by mistake? Tap again to undo. New quests arrive at midnight, Philippine time.</p>
      <p role="status" className="sr-only">{news}</p>
      <ErrorText>{error}</ErrorText>

      {newLevel && <LevelUp level={newLevel} onClose={() => setNewLevel(undefined)} />}
    </Panel>
  );
}

function LevelUp({ level, onClose }: { level: number; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);
  const rank = rankFor(level);
  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="level-up" className="level-up">
      <div className="panel panel-lit p-8 text-center">
        <h2 id="level-up" className="font-display text-2xl font-semibold text-glow">Level up!</h2>
        <p className="my-4 font-display text-8xl leading-none font-bold tabular-nums">{level}</p>
        <p>
          {rank !== rankFor(level - 1)
            ? `You are now a Rank ${rank} hunter.`
            : "You kept your word today. Your hero is stronger for it."}
        </p>
        <button className="btn btn-primary mt-6 w-full" onClick={() => ref.current?.close()}>Keep going</button>
      </div>
    </dialog>
  );
}
