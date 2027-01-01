"use client";

import { useEffect, useRef, useState } from "react";

const READY = 72; // How far the page must be pulled before letting go refreshes it.
const REST = 88; // Where the page waits while refreshing.

/** Pull down from the top to refresh. The page follows the finger, so nothing here re-renders while moving. */
export function PullRefresh({ onRefresh, children }: { onRefresh: () => Promise<void>; children: React.ReactNode }) {
  const page = useRef<HTMLDivElement>(null);
  const gem = useRef<HTMLDivElement>(null);
  const action = useRef(onRefresh);
  const [state, setState] = useState<"idle" | "busy" | "done" | "failed">("idle");
  const [message, setMessage] = useState("");

  useEffect(() => {
    action.current = onRefresh;
  });

  useEffect(() => {
    const el = page.current!;
    const mark = gem.current!;
    let start: { x: number; y: number } | undefined;
    let pull = 0;
    let pulling = false;
    let busy = false;
    let timer: ReturnType<typeof setTimeout>;

    function place(y: number, smooth: boolean) {
      const ease = smooth ? "transform 320ms cubic-bezier(0.32, 0.72, 0, 1), opacity 200ms" : "none";
      el.style.transition = ease;
      mark.style.transition = ease;
      // A leftover transform would trap anything fixed inside the page.
      el.style.transform = y ? `translateY(${y}px)` : "";
      mark.style.transform = `translateY(${y - 84}px) rotate(${Math.min(1, y / READY) * 180}deg)`;
      mark.style.opacity = String(Math.min(1, y / READY));
      mark.toggleAttribute("data-ready", y >= READY);
    }

    function down(e: TouchEvent) {
      start = undefined;
      if (busy || e.touches.length > 1 || window.scrollY > 0 || document.querySelector("dialog[open]")) return;
      start = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }

    function move(e: TouchEvent) {
      if (!start || busy) return;
      const dx = e.touches[0].clientX - start.x;
      const dy = e.touches[0].clientY - start.y;
      if (!pulling) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        // Upward and sideways moves belong to the page.
        if (dy <= Math.abs(dx) || window.scrollY > 0) {
          start = undefined;
          return;
        }
        pulling = true;
      }
      if (e.cancelable) e.preventDefault();
      // Follows closely at first, then resists.
      pull = Math.max(0, 150 * (1 - Math.exp(-dy / 190)));
      place(pull, false);
    }

    async function up(e: TouchEvent) {
      if (!pulling) return;
      pulling = false;
      start = undefined;
      if (e.type === "touchcancel" || pull < READY) return place(0, true);
      busy = true;
      place(REST, true);
      setState("busy");
      setMessage("Refreshing…");
      const shown = new Promise((r) => setTimeout(r, 500));
      let end: "done" | "failed" = "done";
      let text = "Up to date";
      try {
        await Promise.all([action.current(), shown]);
      } catch (error) {
        end = "failed";
        text = (error as Error).message;
      }
      setState(end);
      setMessage(text);
      timer = setTimeout(() => {
        place(0, true);
        setState("idle");
        setMessage("");
        busy = false;
      }, end === "done" ? 650 : 2600);
    }

    el.addEventListener("touchstart", down, { passive: true });
    el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", up);
    el.addEventListener("touchcancel", up);
    return () => {
      clearTimeout(timer);
      el.removeEventListener("touchstart", down);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", up);
      el.removeEventListener("touchcancel", up);
    };
  }, []);

  return (
    <div className="relative">
      <div ref={gem} aria-hidden className="pull-gem" data-state={state}>
        <svg viewBox="0 0 40 40" className="size-10" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M20 3 35 11.5V28.5L20 37 5 28.5V11.5Z" strokeOpacity=".45" />
          <path d="M20 3 35 11.5V28.5L20 37 5 28.5V11.5Z" pathLength="100" strokeDasharray="30 70" className="pull-orbit" />
          {state === "done" ? <path d="m13 20 5 5 9-10" /> : <path d="M20 12 26 20 20 28 14 20Z" fill="currentColor" fillOpacity=".35" />}
        </svg>
      </div>
      <p role="status" className={`pull-text ${state === "failed" ? "text-alert" : "text-mist"}`}>{message}</p>
      <div ref={page} className="pull-page space-y-4">{children}</div>
    </div>
  );
}
