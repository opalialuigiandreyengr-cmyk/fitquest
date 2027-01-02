"use client";

import { collection, doc, getDocFromServer, getDocsFromServer } from "firebase/firestore";
import { useState } from "react";
import type { ChatList, ChatMessage } from "@/lib/chats";
import { api, firebase } from "@/lib/client";
import { today } from "@/lib/date";
import { dailySheet, daysIn, fullCopy, sizeText, type Records } from "@/lib/export";
import type { Hero } from "@/lib/hero";
import type { QuestDay } from "@/lib/quests";
import { finishSaving } from "./coach-chat";
import { Icon, type IconName } from "./icons";
import { ErrorText, Panel, PanelTitle } from "./ui";

/** Reads from the server, never from the phone's copy, which can be missing older days. */
async function collect(uid: string, withChats: boolean): Promise<Records> {
  const { db } = firebase();
  const [hero, days, weights] = await Promise.all([
    getDocFromServer(doc(db, "users", uid)),
    getDocsFromServer(collection(db, "users", uid, "days")),
    getDocsFromServer(collection(db, "users", uid, "weights")),
  ]).catch(() => { throw new Error("Can't reach your records. Check your connection and try again."); });
  const chats: Records["chats"] = [];
  if (withChats) {
    await finishSaving(uid);
    const { chats: list } = await api<ChatList>("/api/chats");
    // A few at a time, so a long list doesn't flood the connection.
    for (let i = 0; i < list.length; i += 5) {
      chats.push(...(await Promise.all(list.slice(i, i + 5).map(async ({ id, title, at }) => ({ title, at, messages: (await api<{ messages: ChatMessage[] | null }>(`/api/chats/${id}`)).messages ?? [] })))));
    }
  }
  return {
    hero: hero.data() as Hero,
    days: Object.fromEntries(days.docs.map((d) => [d.id, d.data() as QuestDay])),
    weights: weights.docs.map((d) => ({ day: d.id, kg: d.data().kg as number })),
    chats,
  };
}

/** Phones open their share sheet, which has Save to Files. Everything else downloads. */
async function hand(file: File) {
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try {
      return await navigator.share({ files: [file] });
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
    }
  }
  const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(file), download: file.name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}

export function DataExport({ uid }: { uid: string }) {
  return (
    <>
      <p>Your records are yours. Save a copy whenever you like.</p>
      <Choice uid={uid} kind="sheet" icon="progress" title="Spreadsheet">One row for each day: quests, food, water, sleep, mood, workouts and body numbers. Opens in Excel, Numbers or Google Sheets.</Choice>
      <Choice uid={uid} kind="copy" icon="save" title="Full copy">Everything FitQuest keeps about you, with your coach chats, in one file for safekeeping. It isn&apos;t made for reading, and the app can&apos;t load it back in yet.</Choice>
      <p className="flex gap-3 text-base text-mist"><Icon name="shield" className="size-6 shrink-0 text-glow" />These files hold health details, so keep them somewhere private. Your email and AI key are never in them.</p>
    </>
  );
}

function Choice({ uid, kind, icon, title, children }: { uid: string; kind: "sheet" | "copy"; icon: IconName; title: string; children: React.ReactNode }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ready, setReady] = useState<{ file: File; days: number }>();

  async function prepare() {
    setBusy(true);
    setError("");
    try {
      const records = await collect(uid, kind === "copy"), day = today();
      const file = kind === "sheet"
        ? new File([dailySheet(records)], `fitquest-${day}.csv`, { type: "text/csv" })
        : new File([fullCopy(records, day)], `fitquest-full-${day}.json`, { type: "application/json" });
      setReady({ file, days: daysIn(records).length });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel className="space-y-4">
      <PanelTitle icon={icon}>{title}</PanelTitle>
      <p>{children}</p>
      {/* Two taps on purpose: phones only open the share sheet straight after one. */}
      {ready ? (
        <>
          <p role="status" className="readout">Ready: {ready.days} {ready.days === 1 ? "day" : "days"}, {sizeText(ready.file.size)}.</p>
          <button type="button" className="btn btn-primary w-full" onClick={() => hand(ready.file)}>Save the {kind === "sheet" ? "spreadsheet" : "full copy"}</button>
        </>
      ) : (
        <button type="button" className="btn btn-primary w-full" disabled={busy} onClick={prepare}>{busy ? "Gathering…" : `Make ${kind === "sheet" ? "a spreadsheet" : "a full copy"}`}</button>
      )}
      <ErrorText>{error}</ErrorText>
    </Panel>
  );
}
