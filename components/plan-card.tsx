"use client";

import { useState } from "react";
import { api } from "@/lib/client";
import type { LogCard } from "@/lib/coach";
import { checkPlan, daysText, planNow, type PlanChange } from "@/lib/plan-change";
import { settleCard } from "./coach-chat";
import { useGame } from "./game";
import { Icon } from "./icons";
import { ErrorText } from "./ui";

/** The coach's offer to change the training days or the workout length. Nothing changes until the person taps. */
export function PlanCard({ messageId, card }: { messageId: string; card: Extract<LogCard, { kind: "plan" }> }) {
  const { day, hero } = useGame();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const now = planNow(hero.profile), check = checkPlan(card, hero.profile);
  const today = card.day === day, no = "no" in check ? check.no : undefined;
  const open = !card.state && today && !no;
  // What it was when it was changed, so the card still reads right later.
  const before = card.from ?? now;

  async function save(change: PlanChange, state: "logged" | "skipped", from?: PlanChange) {
    setBusy(true);
    setError("");
    try {
      await api("/api/plan", { method: "POST", body: change });
      settleCard(messageId, "plan", state, from);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const row = (label: string, to: string, was: string) => (
    <li>
      <span className="block text-base text-mist">{label}</span>
      <span className="font-display text-lg font-semibold">{to}</span>
      {was !== to && <span className="text-base text-mist"> (now {was})</span>}
    </li>
  );
  const long = (n: number) => `${n} minutes`;
  return (
    <section aria-label="Change plan" className={`log-card ${open ? "" : "log-card-settled"}`}>
      <div className="flex items-start gap-3">
        <Icon name="calendar" className="size-7 shrink-0 text-glow" />
        <div className="min-w-0 space-y-1">
          <ul className="space-y-1">
            {card.days && row("Training days", daysText(card.days), card.state ? daysText(card.days) : daysText(before.days ?? now.days))}
            {card.minutes && row("Workout length", long(card.minutes), card.state ? long(card.minutes) : long(before.minutes ?? now.minutes))}
          </ul>
          <p role="status" className={`flex items-center gap-1.5 text-base ${card.state === "logged" ? "text-gold" : "text-mist"}`}>
            {card.state === "logged" && <Icon name="check" className="size-4" />}
            {card.state === "logged" ? "Changed. Your gates follow this now."
              : card.state === "skipped" ? "Not changed."
              : no === "same" ? "This is already your plan."
              : !today ? "Not changed. This is from another day."
              : no === "doctor" ? "This is more training than now. With your health condition, ask your doctor first. Then you can set it in Edit profile."
              : "Change your plan to this?"}
          </p>
        </div>
      </div>
      {open && "change" in check && (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => save(check.change, "logged", { ...(check.change.days && { days: now.days }), ...(check.change.minutes && { minutes: now.minutes }) })}>{busy ? "Saving…" : "Change plan"}</button>
          <button type="button" className="btn" disabled={busy} onClick={() => settleCard(messageId, "plan", "skipped")}>Keep as is</button>
        </div>
      )}
      {card.state === "logged" && today && card.from && <button type="button" className="text-link" disabled={busy} onClick={() => save(card.from!, "skipped")}><Icon name="undo" className="size-5" />{busy ? "Saving…" : "Change it back"}</button>}
      <ErrorText>{error}</ErrorText>
    </section>
  );
}
