"use client";

import { collection, onSnapshot, query, where } from "firebase/firestore";
import { useEffect, useMemo, useState } from "react";
import { withChanges } from "@/lib/changes";
import { firebase } from "@/lib/client";
import type { Hero } from "@/lib/hero";
import type { QuestDay } from "@/lib/quests";
import { useOutbox } from "@/lib/outbox";

// Kept so that coming back shows the list at once while it updates.
let last: { uid: string; days: Record<string, QuestDay> } | undefined;

/** Every day with exercise, entries still on their way included. Only those days are read, so records can cover all of them. */
export function useActivities(uid: string, hero: Hero) {
  const [stored, setStored] = useState(last?.uid === uid ? last.days : undefined);
  const [failed, setFailed] = useState(false);
  const { sent, waiting } = useOutbox();
  useEffect(
    () =>
      onSnapshot(
        query(collection(firebase().db, "users", uid, "days"), where("active", ">", 0)),
        (snap) => {
          last = { uid, days: Object.fromEntries(snap.docs.map((d) => [d.id, d.data() as QuestDay])) };
          setStored(last.days);
        },
        () => setFailed(true),
      ),
    [uid],
  );
  const days = useMemo(() => {
    if (!stored) return;
    const changes = [...sent, ...waiting].filter((c) => c.kind === "activity"), next = { ...stored };
    for (const day of new Set(changes.map((c) => c.day))) {
      const changed = withChanges(hero, day, next[day] ?? null, changes);
      if (changed) next[day] = changed;
    }
    return next;
  }, [hero, stored, sent, waiting]);
  return { days, failed };
}
