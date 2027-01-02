"use client";

import { useRef, useState } from "react";
import { api, forgetRecords } from "@/lib/client";
import { formatDay } from "@/lib/date";
import { daysIn } from "@/lib/export";
import { finishSending } from "@/lib/outbox";
import { MAX_COPY, partsOf, readCopy, type Copy } from "@/lib/restore";
import { finishSaving, stopAnswer } from "./coach-chat";
import { Icon } from "./icons";
import { ErrorText, Panel, PanelTitle } from "./ui";

const many = (n: number, one: string) => `${n.toLocaleString("en-PH")} ${one}${n === 1 ? "" : "s"}`;

/** Sends the copy in parts. The hero goes last, and only then is anything that isn't in the copy removed. */
async function load(copy: Copy, step: (share: number) => void) {
  const put = (body: unknown) => api("/api/restore", { method: "POST", body, large: true });
  const parts = partsOf(copy.days), all = parts.length + 2;
  let done = 0;
  step(0);
  for (const days of parts) {
    await put({ days });
    step(++done / all);
  }
  await put({ chats: copy.chats });
  step(++done / all);
  await put({ hero: copy.hero, weights: copy.weights, keep: Object.keys(copy.days) });
  step(1);
}

/** Puts a full copy back in. `isNew` is for an account without a hero, where there is nothing to replace. */
export function LoadCopy({ uid, isNew }: { uid: string; isNew?: boolean }) {
  const [copy, setCopy] = useState<Copy>();
  const [sure, setSure] = useState(false);
  const [share, setShare] = useState<number>();
  const [error, setError] = useState("");
  const picker = useRef<HTMLInputElement>(null);

  async function choose(file: File | undefined) {
    if (!file) return;
    setError("");
    setSure(false);
    setCopy(undefined);
    const read = file.size > MAX_COPY ? "That file is too big to be a copy from FitQuest." : readCopy(await file.text().catch(() => ""), Date.now(), () => crypto.randomUUID());
    if (typeof read === "string") setError(read);
    else setCopy(read);
  }

  async function start() {
    if (!copy) return;
    if (!sure && !isNew) return setSure(true);
    setError("");
    setShare(0);
    try {
      // What is still on its way would otherwise land on top of the copy.
      stopAnswer();
      if (!isNew && !(await Promise.all([finishSending(), finishSaving(uid)]))[0]) throw new Error("FitQuest is still sending what you logged. Check your connection and try again in a moment.");
      await load(copy, setShare);
      forgetRecords();
      location.replace("/quests");
    } catch (e) {
      setError(`${(e as Error).message} Your file is safe, and you can load it again.`);
      setShare(undefined);
    }
  }

  const busy = share !== undefined;
  return (
    <Panel className="space-y-4">
      <PanelTitle icon="load">{isNew ? "Been here before?" : "Load a full copy"}</PanelTitle>
      <p>{isNew ? "If you saved a full copy, load it to carry on where you left off." : "Puts a full copy back in, on this account or a new one."}</p>
      <input ref={picker} type="file" accept=".json,application/json" aria-label="Full copy file" className="sr-only" tabIndex={-1} onChange={(e) => { void choose(e.target.files?.[0]); e.target.value = ""; }} />
      {copy && (
        <div role="status" className="space-y-3">
          <p className="readout">Copy from {formatDay(copy.savedOn)}, {copy.savedOn.slice(0, 4)}</p>
          <p><strong className="font-semibold break-words">{copy.hero.profile.heroName}</strong>, level {copy.hero.progress.level}, with {many(daysIn(copy).length, "day")}, {many(copy.weights.length, "weigh-in")} and {many(copy.chats.length, "coach chat")}.</p>
          {copy.skipped > 0 && <p className="text-base text-mist">{many(copy.skipped, "entry").replace("entrys", "entries")} couldn&apos;t be read and will be left out.</p>}
          {!isNew && <p className="flex gap-3"><Icon name="warning" className="mt-0.5 size-6 shrink-0 text-gold" />This replaces everything in your account now. To keep that too, save a full copy of it first. Your AI key and reminders stay as they are.</p>}
        </div>
      )}
      {busy ? (
        <div>
          <p className="mb-2">Loading your copy. Keep FitQuest open.</p>
          <div role="progressbar" aria-label="Loading your copy" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share * 100)} className="xp-bar"><div style={{ width: `${Math.max(4, share * 100)}%` }} /></div>
        </div>
      ) : (
        <div className="space-y-3">
          {copy && <button type="button" className={`btn w-full ${sure ? "btn-danger" : "btn-primary"}`} onClick={start}>{sure ? "Yes, replace everything" : "Load this copy"}</button>}
          <button type="button" className={`btn w-full ${copy || isNew ? "" : "btn-primary"}`} onClick={() => picker.current?.click()}>{copy ? "Choose another file" : "Choose the file"}</button>
        </div>
      )}
      <ErrorText>{error}</ErrorText>
    </Panel>
  );
}
