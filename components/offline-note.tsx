"use client";

import { useEffect } from "react";
import { useOnline } from "@/lib/online";
import { Icon } from "./icons";

/** A strip above the tabs while FitQuest can't be reached. */
export function OfflineNote() {
  const online = useOnline();
  useEffect(() => { document.documentElement.toggleAttribute("data-offline", !online); }, [online]);
  return (
    <div role="status" className={online ? "" : "offline-note"}>
      {!online && <><Icon name="offline" className="size-5 shrink-0" /><span>You&apos;re offline. You can look around, but saving needs internet.</span></>}
    </div>
  );
}
