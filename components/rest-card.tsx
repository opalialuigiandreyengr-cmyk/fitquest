"use client";

import { useState } from "react";
import type { LogCard } from "@/lib/coach";
import { settleCard } from "./coach-chat";
import { useGame } from "./game";
import { Icon } from "./icons";
import { useRest } from "./rest-today";
import { ErrorText } from "./ui";

/** The coach's offer to rest today. Nothing changes until the person taps. */
export function RestCard({ messageId, card }: { messageId: string; card: Extract<LogCard, { kind: "rest" }> }) {
  const { day, saved, restToday } = useGame();
  const { resting, open: free, training } = useRest();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const today = card.day === day, open = !card.state && today && free && training && saved !== undefined;

  async function save(rest: boolean) {
    setBusy(true);
    setError("");
    try {
      await restToday(rest);
      settleCard(messageId, "rest", rest ? "logged" : "skipped");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const rested = card.state === "logged" && (!today || resting);
  return (
    <section aria-label="Rest today" className={`log-card ${open ? "" : "log-card-settled"}`}>
      <div className="flex items-start gap-3">
        <Icon name="recover" className="size-7 shrink-0 text-glow" />
        <div className="min-w-0 space-y-1">
          <p className="font-display text-lg font-semibold">Stretching instead of training</p>
          <p role="status" className={`flex items-center gap-1.5 text-base ${rested ? "text-gold" : "text-mist"}`}>
            {rested && <Icon name="check" className="size-4" />}
            {rested ? (today ? "Resting today. Enjoy the stretch." : "You rested that day.")
              : card.state ? "Training stays on."
              : !today ? "Not changed. This is from another day."
              : resting ? "You're already resting today."
              : !free ? "Today's workout is already done. Well earned rest."
              : !training ? "Today is already a rest day."
              : "Only for today. It gives 20 XP and counts for your streak."}
          </p>
        </div>
      </div>
      {open && (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => save(true)}>{busy ? "Saving…" : "Rest today"}</button>
          <button type="button" className="btn" disabled={busy} onClick={() => settleCard(messageId, "rest", "skipped")}>I'll train</button>
        </div>
      )}
      {rested && today && free && <button type="button" className="text-link" disabled={busy} onClick={() => save(false)}><Icon name="undo" className="size-5" />{busy ? "Saving…" : "Train after all"}</button>}
      <ErrorText>{error}</ErrorText>
    </section>
  );
}
