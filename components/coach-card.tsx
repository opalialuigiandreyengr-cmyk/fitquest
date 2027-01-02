"use client";

import { useState } from "react";
import type { LogCard } from "@/lib/coach";
import { settleCard } from "./coach-chat";
import { FoodPicker } from "./food-picker";
import { useGame } from "./game";
import { Icon } from "./icons";
import { ErrorText } from "./ui";

const number = new Intl.NumberFormat("en-PH");

/** The coach's offer to log something. Nothing is saved until the person taps. */
export function CoachCard({ messageId, card }: { messageId: string; card: Exclude<LogCard, { kind: "plan" | "rest" }> }) {
  const { day, pour } = useGame();
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const water = card.kind === "water";
  const what = card.kind === "water" ? `${number.format(card.drinks.reduce((sum, d) => sum + d.ml, 0))} ml of water` : card.text;
  const settle = (state: "logged" | "skipped") => settleCard(messageId, card.kind, state);

  async function logWater() {
    if (card.kind !== "water") return;
    setBusy(true);
    setError("");
    try {
      // Each drink keeps its id, so trying again can't log it twice.
      for (const d of card.drinks) await pour(d.ml, d.id);
      settle("logged");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const open = !card.state && card.day === day;
  return (
    <section aria-label={water ? "Log water" : "Log meal"} className={`log-card ${open ? "" : "log-card-settled"}`}>
      <div className="flex items-start gap-3">
        <Icon name={water ? "water" : "food"} className="size-7 shrink-0 text-glow" />
        <div className="min-w-0">
          <p className="font-medium break-words">{what}</p>
          <p role="status" className={`flex items-center gap-1.5 text-base ${card.state === "logged" ? "text-gold" : "text-mist"}`}>
            {card.state === "logged" && <Icon name="check" className="size-4" />}
            {card.state === "logged" ? "Logged. See it in the Log tab."
              : card.state === "skipped" ? "Not logged."
              : !open ? "Not logged. This is from another day."
              : water ? "Add this to today?" : "AI estimates it, then you check it before it's added."}
          </p>
        </div>
      </div>
      {open && (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="btn btn-primary" disabled={busy} onClick={water ? logWater : () => setChecking(true)}>
            {busy ? "Saving…" : water ? "Log water" : "Check meal"}
          </button>
          <button type="button" className="btn" disabled={busy} onClick={() => settle("skipped")}>Not now</button>
        </div>
      )}
      <ErrorText>{error}</ErrorText>
      {checking && card.kind === "meal" && <FoodPicker describe={card.text} onLogged={() => settle("logged")} onClose={() => setChecking(false)} />}
    </section>
  );
}
