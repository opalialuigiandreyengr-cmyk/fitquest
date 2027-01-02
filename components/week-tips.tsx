"use client";

import Link from "next/link";
import { useState } from "react";
import { api, ApiError, PHONE_KEY } from "@/lib/client";
import { savedTipsSchema, TIPS_BACK, type SavedTips } from "@/lib/tips";
import { AiCore } from "./art/ai-core";
import { Icon } from "./icons";
import { ErrorText, Panel, PanelTitle } from "./ui";

const KEY = (uid: string) => `${PHONE_KEY}tips:${uid}`;
const KEPT = 12;
function load(uid: string): Record<string, SavedTips> {
  try {
    return savedTipsSchema.parse(JSON.parse(localStorage.getItem(KEY(uid)) ?? "{}"));
  } catch {
    return {};
  }
}
function keep(uid: string, week: string, tips: SavedTips) {
  const all = Object.entries({ ...load(uid), [week]: tips }).sort(([a], [b]) => (a < b ? 1 : -1)).slice(0, KEPT);
  try {
    localStorage.setItem(KEY(uid), JSON.stringify(Object.fromEntries(all)));
  } catch {} // A full phone still shows them now.
}

/** Tips from AI, only after a tap. `facts` is exactly what would be sent, or null when it is too early. */
export function WeekTips({ uid, week, back, facts }: { uid: string; week: string; back: number; facts: string[] | null }) {
  const [tips, setTips] = useState<SavedTips | undefined>(() => load(uid)[week]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [noKey, setNoKey] = useState(false);
  const open = back <= TIPS_BACK;
  if (!tips && !open) return null;

  async function get() {
    setBusy(true);
    setError("");
    setNoKey(false);
    try {
      const fresh = await api<SavedTips>("/api/ai/tips", { method: "POST", body: { week }, large: true });
      keep(uid, week, fresh);
      setTips(fresh);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) setNoKey(true);
      else setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const changed = !!tips && open && !!facts && facts.join("\n") !== tips.facts;
  return (
    <Panel className="space-y-3">
      <PanelTitle icon="ai">AI tips</PanelTitle>
      {busy ? (
        <div role="status" className="space-y-2 text-center">
          <AiCore awake className="mx-auto w-32" />
          <p className="font-display text-xl font-semibold">Reading your week…</p>
          <p className="text-mist">Free AI can take up to a minute. Keep the app open.</p>
        </div>
      ) : tips ? (
        <>
          <dl className="space-y-2">
            <div className="readout"><dt className="text-base text-mist">What went well</dt><dd>{tips.good}</dd></div>
            <div className="readout border-l-gold!"><dt className="text-base text-mist">{back ? "Try this next" : "Try this"}</dt><dd>{tips.next}</dd></div>
          </dl>
          <p className="text-base text-mist">Written by AI, so it can be wrong. Skip anything that doesn't suit you or hurts.</p>
        </>
      ) : facts ? (
        <p>See what went well {back ? "last week" : "so far"}, and one small thing to try.</p>
      ) : <p className="text-mist">{back ? "There wasn't enough in this week for tips." : "Tips open after 3 days with at least one cleared quest."}</p>}
      {noKey && <p className="chat-note">AI needs your OpenRouter key first. The rest of this report works without it. <Link href="/settings/ai" className="text-link">Open AI settings</Link></p>}
      <ErrorText>{error}</ErrorText>
      {!busy && facts && open && (!tips || changed) && (
        <>
          <button type="button" className={`btn w-full ${tips ? "" : "btn-primary"}`} onClick={get}><Icon name="ai" className="size-5" />{tips ? "Get new tips" : "Get my tips"}</button>
          <p className="text-base text-mist">Totals from this report go to OpenRouter and a free AI model, which may keep them. It uses 1 or 2 of your free requests.</p>
          <details>
            <summary className="text-link cursor-pointer">What the AI gets</summary>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-base">{facts.map((f) => <li key={f}>{f}</li>)}</ul>
            <p className="mt-2 text-base text-mist">Only these lines. Never your name, weight, calories, foods, mood or notes.</p>
          </details>
        </>
      )}
    </Panel>
  );
}
