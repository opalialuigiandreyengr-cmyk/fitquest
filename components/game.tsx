"use client";

import { doc, getDocFromServer, onSnapshot } from "firebase/firestore";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { api, firebase } from "@/lib/client";
import { today } from "@/lib/date";
import type { Food } from "@/lib/foods";
import type { Hero } from "@/lib/hero";
import type { Mood } from "@/lib/mood";
import type { QuestDay } from "@/lib/quests";
import { MINIMUM } from "@/lib/streak";
import type { Drink } from "@/lib/water";
import { LevelUp } from "./level-up";
import { hasUpdate } from "@/lib/version";
import { Panel, Skeleton } from "./ui";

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

type Game = {
  uid: string;
  hero: Hero;
  day: string;
  /** Today's saved document, null if nothing is saved yet, undefined while loading. */
  saved: QuestDay | null | undefined;
  failed: boolean;
  isDone: (questId: string) => boolean;
  toggleQuest: (questId: string, done: boolean) => Promise<void>;
  /** Drinks still on their way to the server. */
  pours: Drink[];
  /** Reusing the same id makes a retry safe. */
  pour: (ml: number, id?: string) => Promise<void>;
  removeDrink: (id: string) => Promise<void>;
  /** Reusing the same id makes a retry safe. */
  addMeal: (id: string, food: Food, qty: number) => Promise<void>;
  removeMeal: (id: string) => Promise<void>;
  /** Saves last night's sleep, or removes it with null. Repeating it is safe. */
  saveSleep: (times: { bed: string; wake: string } | null) => Promise<void>;
  /** Changes only the given parts of how today feels, or removes it with null. Repeating it is safe. */
  saveMood: (change: Partial<Mood> | null) => Promise<void>;
  /** Saves today's cleared gate. Repeating it is safe. */
  saveWorkout: (result: object) => Promise<void>;
  /** Picks up the reward for a beaten boss. Repeating it is safe. */
  claimBoss: () => Promise<void>;
  /** Gets the newest app if there is one, otherwise the newest data. */
  refresh: () => Promise<void>;
};

const Context = createContext<Game | null>(null);

export function useGame(): Game {
  const game = useContext(Context);
  if (!game) throw new Error("useGame needs a GameProvider above it.");
  return game;
}

/** Shares the hero and today's progress across every tab. */
export function GameProvider({ uid, hero, children }: { uid: string; hero: Hero; children: React.ReactNode }) {
  const day = useToday();
  // Remounting at midnight drops anything left over from yesterday.
  return <Day key={day} day={day} uid={uid} hero={hero}>{children}</Day>;
}

const matches = (data: QuestDay | null, id: string, done: boolean) => (id === MINIMUM.id ? !!data?.minimum : data?.done.includes(id) ?? false) === done;

function Day({ day, uid, hero, children }: { day: string; uid: string; hero: Hero; children: React.ReactNode }) {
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

  async function send(path: string, body: object, levelAfter = 0) {
    const result = await api<{ level: number; leveledUp: boolean }>(path, { method: "POST", body: { day, ...body } });
    if (result.leveledUp) setTimeout(() => setNewLevel(result.level), levelAfter);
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

  async function pour(ml: number, id: string = crypto.randomUUID()) {
    const drink = { id, ml };
    setPours((p) => [...p.filter((d) => d.id !== id), drink]);
    try {
      await send("/api/water", { add: drink });
    } catch (e) {
      setPours((p) => p.filter((d) => d.id !== drink.id));
      throw e;
    }
  }

  async function refresh() {
    if (await hasUpdate()) {
      location.reload();
      // Keep the spinner until the page goes.
      return new Promise<void>(() => {});
    }
    const { db } = firebase();
    try {
      // The live listeners above pick up whatever these bring in.
      await Promise.all([getDocFromServer(doc(db, "users", uid)), getDocFromServer(doc(db, "users", uid, "days", day))]);
    } catch {
      throw new Error("Your data couldn't be refreshed. Check your connection.");
    }
  }

  const game: Game = {
    uid,
    hero,
    day,
    saved,
    failed,
    isDone: (id) => ticks[id] ?? !matches(saved ?? null, id, false),
    toggleQuest,
    pours: pours.filter((d) => !saved?.drinks?.some((s) => s.id === d.id)),
    pour,
    removeDrink: (id) => send("/api/water", { remove: id }),
    addMeal: (id, food, qty) => send("/api/meals", { add: { id, food, qty } }),
    removeMeal: (id) => send("/api/meals", { remove: id }),
    saveSleep: (sleep) => send("/api/sleep", { sleep }),
    saveMood: (mood) => send("/api/mood", { mood }),
    saveWorkout: (result) => send("/api/workout", result),
    claimBoss: () => send("/api/boss", {}, 3200) /* The win gets its moment before a level up. */,
    refresh,
  };

  return (
    <Context.Provider value={game}>
      {children}
      {newLevel && <LevelUp level={newLevel} onClose={() => setNewLevel(undefined)} />}
    </Context.Provider>
  );
}

/** Stands in for a panel until today's data arrives. */
export function DayLoading() {
  const { failed } = useGame();
  return (
    <Panel>
      {failed ? <p role="status" className="text-mist">Today couldn't be loaded. Reopen the app to try again.</p> : <Skeleton label="Loading today" />}
    </Panel>
  );
}
