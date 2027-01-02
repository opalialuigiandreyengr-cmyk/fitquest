"use client";

import { useEffect } from "react";
import { useOnline } from "@/lib/online";
import { clearRefused, useOutbox } from "@/lib/outbox";
import { Icon } from "./icons";

const entries = (n: number) => `${n} ${n === 1 ? "entry" : "entries"}`;

/** A strip above the tabs while FitQuest can't be reached, or while entries still wait to be sent. */
export function OfflineNote() {
  const online = useOnline();
  const { waiting, stuck, refused } = useOutbox();
  const n = waiting.length;
  const text = refused ? `${entries(refused.count)} couldn't be saved. ${refused.reason}`
    : !online ? (n ? `You're offline. ${entries(n)} will send when you're back.` : "You're offline. What you log is kept here and sent later.")
    : stuck && n ? `Sending ${entries(n)}…` : "";
  useEffect(() => { document.documentElement.toggleAttribute("data-offline", !!text); }, [text]);
  return (
    <div role="status" className={text ? "offline-note" : ""}>
      {text && <><Icon name="offline" className="size-5 shrink-0" /><span>{text}</span></>}
      {refused && <button type="button" className="text-link" onClick={clearRefused}>Okay</button>}
    </div>
  );
}
