"use client";

import Link from "next/link";
import { useState } from "react";
import { api, forgetRecords, leaveTo, setErasing } from "@/lib/client";
import { finishSending } from "@/lib/outbox";
import { finishSaving, stopAnswer } from "./coach-chat";
import { Icon, type IconName } from "./icons";
import { ErrorText, Field, Panel, PanelTitle } from "./ui";

async function clearAll(uid: string) {
  stopAnswer();
  // An entry still on its way would otherwise land in the fresh start.
  if (!(await Promise.all([finishSending(), finishSaving(uid)]))[0]) throw new Error("FitQuest is still sending what you logged. Check your connection and try again in a moment.");
  await api("/api/account", { method: "POST" });
  forgetRecords();
  location.replace("/quests");
}

async function deleteAll() {
  stopAnswer();
  setErasing(true);
  try {
    const { signIn } = await api<{ signIn: boolean }>("/api/account", { method: "DELETE" });
    await leaveTo(signIn ? "/?deleted" : "/?deleted=records");
  } catch (e) {
    setErasing(false);
    throw e;
  }
}

export function Erase({ uid }: { uid: string }) {
  return (
    <>
      <p className="flex gap-3"><Icon name="warning" className="mt-0.5 size-6 shrink-0 text-gold" /><span>Neither of these can be undone. If you may want your records back, <Link href="/settings/export" transitionTypes={["push"]} className="text-glow underline underline-offset-4">save a full copy</Link> first.</span></p>
      <Choice icon="undo" title="Clear my data" word="CLEAR" run={() => clearAll(uid)} label="Clear my data" busyLabel="Clearing…">
        <p>Start over from level 1. This erases your days, meals, workouts, weigh-ins, measurements, own foods, chats, gold and everything from the shop.</p>
        <p className="text-base text-mist">Your profile, goal, reminders and AI key stay.</p>
      </Choice>
      <Choice icon="trash" title="Delete my account" word="DELETE" run={deleteAll} label="Delete my account" busyLabel="Deleting…">
        <p>Erases everything FitQuest keeps about you, your AI key and your FitQuest sign-in, then signs you out.</p>
        <p className="text-base text-mist">Your Google account isn&apos;t touched. Signing in again later starts a new, empty account.</p>
      </Choice>
    </>
  );
}

/** Two steps and a typed word, so it can't happen by accident. */
function Choice({ icon, title, word, label, busyLabel, run, children }: { icon: IconName; title: string; word: string; label: string; busyLabel: string; run: () => Promise<void>; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function go(e: React.FormEvent) {
    e.preventDefault();
    if (typed.trim().toUpperCase() !== word) return setError(`Type ${word} first.`);
    setBusy(true);
    setError("");
    try {
      await run();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <Panel className="space-y-4">
      <PanelTitle icon={icon}>{title}</PanelTitle>
      {children}
      {open ? (
        <form onSubmit={go} className="space-y-4" noValidate>
          <Field label={`Type ${word} to confirm`} value={typed} onChange={(e) => { setTyped(e.target.value); setError(""); }} error={error} autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false} disabled={busy} />
          <button className="btn btn-danger w-full" disabled={busy}>{busy ? busyLabel : label}</button>
          <button type="button" className="btn w-full" disabled={busy} onClick={() => { setOpen(false); setTyped(""); setError(""); }}>Cancel</button>
        </form>
      ) : (
        <>
          <button type="button" className="btn w-full text-alert" onClick={() => setOpen(true)}>{label}…</button>
          <ErrorText>{error}</ErrorText>
        </>
      )}
    </Panel>
  );
}
