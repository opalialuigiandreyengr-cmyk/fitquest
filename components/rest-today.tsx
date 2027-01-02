"use client";

import { useState } from "react";
import { canSwap, questsFor } from "@/lib/quests";
import { useGame } from "./game";
import { Icon } from "./icons";
import { ErrorText } from "./ui";

/** What can still be done about today: rest, train after all, or nothing any more. */
export function useRest() {
  const { day, hero, saved } = useGame();
  const today = saved ?? { quests: questsFor(hero, day), done: [] };
  return { resting: !!saved?.rest, open: canSwap(today), training: today.quests.some((q) => q.id === "train") };
}

/** One tap swaps today's training for easy stretching, and one tap brings it back. */
export function RestToday() {
  const { saved, restToday } = useGame();
  const { resting, open, training } = useRest();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (saved === undefined || !open || !(resting || training)) return null;

  async function swap() {
    setBusy(true);
    setError("");
    try {
      await restToday(!resting);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <div className="rows">
        <button type="button" className="row" disabled={busy} onClick={swap}>
          <span className="icon-plate"><Icon name={resting ? "train" : "recover"} className="size-5" /></span>
          <span className="min-w-0 flex-1">
            <span className="block font-medium">{resting ? "Train after all" : "Too tired? Rest today"}</span>
            <span className="block text-base leading-snug text-mist">{resting ? "You're resting today. Rest is part of training." : "Easy stretching instead, for 20 XP. It counts for your streak."}</span>
          </span>
        </button>
      </div>
      <ErrorText>{error}</ErrorText>
    </div>
  );
}
