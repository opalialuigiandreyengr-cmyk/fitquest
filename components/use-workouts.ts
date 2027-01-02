"use client";

import { collection, documentId, onSnapshot, query, where } from "firebase/firestore";
import { useEffect, useMemo, useState } from "react";
import { firebase } from "@/lib/client";
import { featsFrom, pastFrom, weekStart, type Feats, type PastWorkout } from "@/lib/feats";
import type { QuestDay } from "@/lib/quests";
import { useGame } from "./game";

// Kept so that coming back to a tab shows the list at once while it updates.
let last: { uid: string; past: PastWorkout[] } | undefined;

/** Cleared gates of the last `weeks` weeks, newest first. Undefined while loading. Zero weeks asks for nothing. */
export function useWorkouts(weeks: number) {
  const { uid, day } = useGame();
  const [past, setPast] = useState(last?.uid === uid ? last.past : undefined);
  const [failed, setFailed] = useState(false);
  const from = weeks && weekStart(day, weeks - 1);
  useEffect(() => {
    if (!from) return;
    return onSnapshot(
      query(collection(firebase().db, "users", uid, "days"), where(documentId(), ">=", from)),
      (snap) => {
        last = { uid, past: pastFrom(snap.docs.map((d) => [d.id, d.data() as QuestDay])) };
        setPast(last.past);
      },
      () => setFailed(true),
    );
  }, [uid, from]);
  return { past, failed, from };
}

/** Totals and bests. Before the first workout saved with them, they are worked out from recent days. */
export function useFeats(): Feats {
  const { feats } = useGame().hero;
  const { past } = useWorkouts(feats ? 0 : 12);
  return useMemo(() => feats ?? featsFrom(past ?? []), [feats, past]);
}
