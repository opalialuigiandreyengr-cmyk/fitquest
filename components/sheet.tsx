"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";

/** A window over the whole screen, with its title and a way out at the top. `full` lets what is inside fill it, edge to edge. */
export function Sheet({ title, full, onClose, children }: { title: string; full?: boolean; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null), [leaving, setLeaving] = useState(false);
  useEffect(() => ref.current?.showModal(), []);
  function close() {
    // Lets the window slide away first.
    setLeaving(true);
    setTimeout(() => ref.current?.close(), 240);
  }
  const head = (
    <div className={`sheet-head ${full ? "mx-0!" : ""}`}>
      <h2 className="min-w-0 flex-1 font-display text-2xl leading-tight font-semibold">{title}</h2>
      <button type="button" className="sheet-nav" aria-label="Close" onClick={close}><Icon name="close" /></button>
    </div>
  );
  return (
    <dialog ref={ref} onClose={onClose} onCancel={(e) => { e.preventDefault(); close(); }} aria-label={title} className={`sheet ${full ? "map-sheet" : ""} ${leaving ? "sheet-leaving" : ""}`}>
      {full ? <>{head}{children}</> : <div className="mx-auto max-w-xl space-y-4 px-4">{head}{children}</div>}
    </dialog>
  );
}
