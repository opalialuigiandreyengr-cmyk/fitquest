"use client";

import { collection, documentId, onSnapshot, query, where } from "firebase/firestore";
import { useEffect, useState } from "react";
import { firebase } from "@/lib/client";
import { today } from "@/lib/date";
import type { WeighIn } from "@/lib/weight";

// Kept so that coming back to a tab shows the chart at once while it updates.
let last: { uid: string; entries: WeighIn[] } | undefined;

/** The last year of weigh-ins, oldest first. Undefined while loading. */
export function useWeights(uid: string) {
  const [entries, setEntries] = useState(last?.uid === uid ? last.entries : undefined);
  const [failed, setFailed] = useState(false);
  useEffect(
    () =>
      onSnapshot(
        query(collection(firebase().db, "users", uid, "weights"), where(documentId(), ">=", today(new Date(Date.now() - 365 * 86_400_000)))),
        (snap) => {
          last = { uid, entries: snap.docs.map((d) => ({ day: d.id, kg: d.data().kg as number })) };
          setEntries(last.entries);
        },
        () => setFailed(true),
      ),
    [uid],
  );
  return { entries, failed };
}
