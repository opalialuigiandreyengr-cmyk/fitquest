"use client";

import { useEffect, useRef, useState } from "react";
import { CHAT_SPACE, sizeText, type ChatList } from "@/lib/chats";
import { api } from "@/lib/client";
import { TIME_ZONE, today } from "@/lib/date";
import { deleteChat, finishSaving, openChat } from "./coach-chat";
import { useGame } from "./game";
import { Icon } from "./icons";
import { ErrorText, Skeleton } from "./ui";

const time = new Intl.DateTimeFormat("en-PH", { timeZone: TIME_ZONE, hour: "numeric", minute: "2-digit" });
const date = new Intl.DateTimeFormat("en-PH", { timeZone: TIME_ZONE, month: "short", day: "numeric", year: "numeric" });

/** Like "Today, 3:20 PM" or "Jan 2, 2027". */
export function whenText(at: number): string {
  const day = today(new Date(at));
  if (day === today()) return `Today, ${time.format(at)}`;
  if (day === today(new Date(Date.now() - 86_400_000))) return `Yesterday, ${time.format(at)}`;
  return date.format(at);
}

/** Full-screen list of saved chats: open one, or delete some to free space. */
export function ChatHistory({ openId, onOpen, onClose }: { openId?: string; onOpen: () => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { uid } = useGame();
  const [list, setList] = useState<ChatList>();
  const [sure, setSure] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState("");
  const [news, setNews] = useState("");

  useEffect(() => {
    ref.current?.showModal();
    let current = true;
    // Saving first puts the open chat in the list.
    finishSaving(uid).then(() => api<ChatList>("/api/chats")).then((r) => current && setList(r), (e: Error) => current && setError(e.message));
    return () => {
      current = false;
    };
  }, [uid]);

  function close() {
    setLeaving(true);
    setTimeout(() => ref.current?.close(), 240);
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    setNews("");
    try {
      await action();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      setSure(undefined);
    }
  }

  const remove = (id?: string) =>
    run(async () => {
      await deleteChat(id);
      setList(await api<ChatList>("/api/chats"));
      setNews(id ? "Chat deleted." : "All chats deleted.");
    });

  const share = list ? Math.min(1, list.used / CHAT_SPACE.total) : 0;
  return (
    <dialog ref={ref} onClose={onClose} onCancel={(e) => { e.preventDefault(); close(); }} aria-labelledby="chats-title" className={`sheet ${leaving ? "sheet-leaving" : ""}`}>
      <div className="mx-auto max-w-xl space-y-4 px-4">
        <div className="sheet-head">
          <h2 id="chats-title" className="min-w-0 flex-1 font-display text-2xl leading-tight font-semibold">Past chats</h2>
          <button type="button" className="sheet-nav" aria-label="Close" onClick={close}><Icon name="close" /></button>
        </div>
        {!list && !error && <Skeleton label="Loading your chats" />}
        {list && (
          <>
            <div>
              <p className="flex justify-between gap-3"><span className="font-medium">Your space</span><span className="text-mist tabular-nums">{sizeText(list.used)} of {sizeText(CHAT_SPACE.total)}</span></p>
              <div className="space-bar"><span className={share > 0.9 ? "bg-gold!" : ""} style={{ width: `${share * 100}%` }} /></div>
            </div>
            <p role="status" className="sr-only">{news}</p>
            <ErrorText>{error}</ErrorText>
            {list.chats.length === 0 && <p className="text-mist">No saved chats yet. Chats save here by themselves.</p>}
            <ul aria-label="Saved chats" className="space-y-2">
              {list.chats.map((c) => (
                <li key={c.id} className="flex">
                  <button type="button" className="food-row min-w-0 flex-1" disabled={busy} onClick={() => run(async () => { await openChat(c.id); onOpen(); close(); })}>
                    <span className="min-w-0">
                      <span className="block font-medium break-words">{c.title}</span>
                      <span className={`block text-base leading-snug ${c.id === openId ? "text-glow" : "text-mist"}`}>{c.id === openId ? "Open now" : whenText(c.at)}, {sizeText(c.bytes)}</span>
                    </span>
                  </button>
                  {sure === c.id
                    ? <button type="button" className="quick-add w-auto! px-3 text-alert!" disabled={busy} onClick={() => remove(c.id)}>Delete</button>
                    : <button type="button" className="quick-add" aria-label={`Delete ${c.title}`} disabled={busy} onClick={() => setSure(c.id)}><Icon name="close" /></button>}
                </li>
              ))}
            </ul>
            {list.chats.length > 1 && (
              <button type="button" className="text-link text-alert!" disabled={busy} onClick={() => (sure === "all" ? remove() : setSure("all"))}>
                <Icon name="close" className="size-5" />{sure === "all" ? "Tap again to delete all" : "Delete all chats"}
              </button>
            )}
            <p className="text-base text-mist">Only you can open these in the app. Deleting can't be undone, and it doesn't change your logged meals or water.</p>
          </>
        )}
        {!list && <ErrorText>{error}</ErrorText>}
      </div>
    </dialog>
  );
}
