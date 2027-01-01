import Link from "next/link";
import { ViewTransition } from "react";
import { Icon } from "./icons";

/** Which way a screen moves. Links choose one with `transitionTypes`. Anything else swaps without motion. */
const MOVES = { push: "push", pop: "pop", "tab-next": "tab-next", "tab-prev": "tab-prev", default: "none" };

/** Wrap every page in this, in page.tsx, so it can slide in and out. */
export function Screen({ className = "space-y-4", children }: { className?: string; children: React.ReactNode }) {
  return (
    <ViewTransition enter={MOVES} exit={MOVES} default="none">
      <div className={className}>{children}</div>
    </ViewTransition>
  );
}

/** A screen opened from another one: a fixed title bar with a way back, and no tabs. */
export function SubScreen({ title, back, backLabel, children }: { title: string; back: string; backLabel: string; children: React.ReactNode }) {
  return (
    <Screen>
      <div className="sub-head">
        <Link href={back} transitionTypes={["pop"]} aria-label={backLabel} className="sheet-nav"><Icon name="back" /></Link>
        <h1 className="min-w-0 flex-1 font-display text-2xl leading-tight font-semibold">{title}</h1>
      </div>
      {children}
    </Screen>
  );
}
