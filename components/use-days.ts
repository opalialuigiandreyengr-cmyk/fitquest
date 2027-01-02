"use client";

import { collection, documentId, onSnapshot, query, where } from "firebase/firestore";
import { useEffect, useState } from "react";
import { firebase } from "@/lib/client";
import type { QuestDay } from "@/lib/quests";

type Days = Record<string, QuestDay>;
// Kept so that a week already seen shows at once while it updates.
const seen = new Map<string, Days>();

/** Saved days from `from` to `to`. Undefined while loading. */
export function useDays(uid: string, from: string, to: string) {
  const key = `${uid}/${from}/${to}`;
  const [, redraw] = useState(0);
  const [failed, setFailed] = useState("");
  useEffect(
    () =>
      onSnapshot(
        query(collection(firebase().db, "users", uid, "days"), where(documentId(), ">=", from), where(documentId(), "<=", to)),
        (snap) => {
          seen.set(key, Object.fromEntries(snap.docs.map((d) => [d.id, d.data() as QuestDay])));
          redraw((n) => n + 1);
        },
        () => setFailed(key),
      ),
    [uid, from, to, key],
  );
  return { days: seen.get(key), failed: failed === key };
}
