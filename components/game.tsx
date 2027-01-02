"use client";

import { doc, getDocFromServer, onSnapshot } from "firebase/firestore";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api, firebase } from "@/lib/client";
import { tooMuch, withChanges, type Change } from "@/lib/changes";
import { today } from "@/lib/date";
import type { Food } from "@/lib/foods";
import type { Hero } from "@/lib/hero";
import type { Mood } from "@/lib/mood";
import { finishSending, forgetSent, keep, onLevelUp, pending, useOutbox } from "@/lib/outbox";
import type { QuestDay } from "@/lib/quests";
import { MINIMUM } from "@/lib/streak";
import type { Workout } from "@/lib/workout";
import { BadgeNews } from "./badge-news";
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
  /** Today with everything logged so far, null if nothing is yet, undefined while loading. */
  saved: QuestDay | null | undefined;
  failed: boolean;
  isDone: (questId: string) => boolean;
  toggleQuest: (questId: string, done: boolean) => Promise<void>;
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
  /** Swaps today's training for stretching, or back. Repeating it is safe. */
  restToday: (rest: boolean) => Promise<void>;
  removeActivity: (id: string) => Promise<void>;
  /** Saves today's cleared gate. Repeating it is safe. */
  saveWorkout: (result: Workout & { planned: number }) => Promise<void>;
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

type Without<T> = T extends unknown ? Omit<T, "day"> : never;
type Entry = Without<Change>;

function Day({ day, uid, hero, children }: { day: string; uid: string; hero: Hero; children: React.ReactNode }) {
  const [stored, setStored] = useState<QuestDay | null>();
  const latest = useRef<QuestDay | null>(null);
  const [failed, setFailed] = useState(false);
  const [newLevel, setNewLevel] = useState<number>();
  const { sent, waiting } = useOutbox();
  // Entries show right away, whether or not the server has them yet.
  const saved = useMemo(() => stored === undefined ? undefined : withChanges(hero, day, stored, [...sent, ...waiting]), [hero, day, stored, sent, waiting]);

  useEffect(() => onLevelUp(setNewLevel), []);
  useEffect(() => {
    if (!sent.length || stored === undefined) return;
    if (withChanges(hero, day, stored, sent) === stored) return forgetSent(sent);
    // Changed again somewhere else in the meantime. What is saved wins.
    const timer = setTimeout(() => forgetSent(sent), 4000);
    return () => clearTimeout(timer);
  }, [hero, day, stored, sent]);

  useEffect(
    () =>
      onSnapshot(
        doc(firebase().db, "users", uid, "days", day),
        (snap) => {
          latest.current = (snap.data() as QuestDay | undefined) ?? null;
          setStored(latest.current);
        },
        () => setFailed(true),
      ),
    [uid, day],
  );

  async function log(entry: Entry) {
    const change = { ...entry, day } as Change;
    if ("add" in change.data) {
      // The server checks this too, but without internet its answer would come too late.
      const next = withChanges(hero, day, latest.current, [...pending(), change]);
      const over = next && tooMuch(next);
      if (over) throw new Error(over);
    }
    await keep(change);
  }

  async function claim() {
    // The last hits have to land first.
    await finishSending();
    const result = await api<{ level: number; leveledUp: boolean }>("/api/boss", { method: "POST", body: { day } });
    // The win gets its moment before a level up.
    if (result.leveledUp) setTimeout(() => setNewLevel(result.level), 3200);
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
    isDone: (id) => (id === MINIMUM.id ? !!saved?.minimum : !!saved?.done.includes(id)),
    toggleQuest: (id, done) => log({ kind: "quests", data: { id, done } }),
    pour: (ml, id = crypto.randomUUID()) => log({ kind: "water", data: { add: { id, ml } } }),
    removeDrink: (id) => log({ kind: "water", data: { remove: id } }),
    addMeal: (id, food, qty) => log({ kind: "meals", data: { add: { id, food, qty } } }),
    removeMeal: (id) => log({ kind: "meals", data: { remove: id } }),
    saveSleep: (sleep) => log({ kind: "sleep", data: { sleep } }),
    saveMood: (mood) => log({ kind: "mood", data: { mood } }),
    restToday: (rest) => log({ kind: "rest", data: { rest } }),
    removeActivity: (id) => log({ kind: "activity", data: { remove: id } }),
    saveWorkout: (data) => log({ kind: "workout", data }),
    claimBoss: claim,
    refresh,
  };

  return (
    <Context.Provider value={game}>
      {children}
      <BadgeNews hero={hero} />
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
