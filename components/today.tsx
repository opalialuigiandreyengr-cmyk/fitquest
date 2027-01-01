"use client";

import { doc, onSnapshot } from "firebase/firestore";
import { useEffect, useRef, useState } from "react";
import { api, firebase } from "@/lib/client";
import { today } from "@/lib/date";
import type { Hero } from "@/lib/hero";
import type { QuestDay } from "@/lib/quests";
import type { Drink } from "@/lib/water";
import { LevelUp } from "./level-up";
import { QuestBoard } from "./quest-board";
import { Panel } from "./ui";
import { WaterTracker } from "./water-tracker";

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

export function Today({ uid, hero }: { uid: string; hero: Hero }) {
  const day = useToday();
  // Remounting at midnight drops anything left over from yesterday.
  return <Day key={day} day={day} uid={uid} hero={hero} />;
}

const matches = (data: QuestDay | null, id: string, done: boolean) => (data?.done.includes(id) ?? false) === done;

function Day({ day, uid, hero }: { day: string; uid: string; hero: Hero }) {
  const [saved, setSaved] = useState<QuestDay | null>();
  const latest = useRef<QuestDay | null>(null);
  const [failed, setFailed] = useState(false);
  const [newLevel, setNewLevel] = useState<number>();
  // Changes shown right away, until the saved day catches up.
  const [ticks, setTicks] = useState<Record<string, boolean>>({});
  const [pours, setPours] = useState<Drink[]>([]);

  const settle = () => {
    const data = latest.current;
    setTicks((t) => Object.fromEntries(Object.entries(t).filter(([id, done]) => !matches(data, id, done))));
    setPours((p) => p.filter((d) => !data?.drinks?.some((s) => s.id === d.id)));
  };

  useEffect(
    () =>
      onSnapshot(
        doc(firebase().db, "users", uid, "days", day),
        (snap) => {
          latest.current = (snap.data() as QuestDay | undefined) ?? null;
          setSaved(latest.current);
          settle();
        },
        () => setFailed(true),
      ),
    [uid, day],
  );

  async function send(path: string, body: object) {
    const result = await api<{ level: number; leveledUp: boolean }>(path, { method: "POST", body: { day, ...body } });
    if (result.leveledUp) setNewLevel(result.level);
    settle();
  }

  async function toggleQuest(id: string, done: boolean) {
    setTicks((t) => ({ ...t, [id]: done }));
    try {
      await send("/api/quests", { id, done });
    } catch (e) {
      setTicks(({ [id]: _, ...rest }) => rest);
      throw e;
    }
  }

  async function pour(ml: number) {
    const drink = { id: crypto.randomUUID(), ml };
    setPours((p) => [...p, drink]);
    try {
      await send("/api/water", { add: drink });
    } catch (e) {
      setPours((p) => p.filter((d) => d.id !== drink.id));
      throw e;
    }
  }

  if (saved === undefined) {
    return (
      <Panel>
        <p role="status" className="text-mist">
          {failed ? "Today couldn't be loaded. Reopen the app to try again." : "Loading today's quests…"}
        </p>
      </Panel>
    );
  }

  const done = (id: string) => ticks[id] ?? !matches(saved, id, false);
  return (
    <>
      <QuestBoard day={day} saved={saved} hero={hero} isDone={done} onToggle={toggleQuest} />
      <WaterTracker
        saved={saved}
        hero={hero}
        pours={pours.filter((d) => !saved?.drinks?.some((s) => s.id === d.id))}
        onPour={pour}
        onRemove={(id) => send("/api/water", { remove: id })}
      />
      {newLevel && <LevelUp level={newLevel} onClose={() => setNewLevel(undefined)} />}
    </>
  );
}
