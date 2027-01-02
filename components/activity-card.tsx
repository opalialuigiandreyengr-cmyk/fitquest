"use client";

import { useMemo, useState } from "react";
import { clock, kindOf, kmText, nameOf, setText, speedText, summaryOf, type Activity } from "@/lib/activity";
import { openRoute } from "@/lib/track";
import { Icon } from "./icons";
import { RouteMap } from "./route-map";
import { ShareWalk } from "./share-walk";

/** Minutes for each kilometre. A longer bar is a faster one. */
export function Splits({ type, splits }: { type: Activity["type"]; splits: number[] }) {
  const quickest = Math.min(...splits);
  return (
    <ol aria-label="Each kilometre" className="space-y-1">
      {splits.map((s, i) => (
        <li key={i} className="flex items-center gap-3">
          <span className="w-12 shrink-0 text-base text-mist tabular-nums">{i + 1} km</span>
          <span aria-hidden className="h-4 min-w-0 flex-1"><i className="block h-full bg-[var(--x2f93d6)]" style={{ width: `${(quickest / s) * 100}%`, borderRadius: "0 4px 4px 0" }} /></span>
          <span className="shrink-0 text-right tabular-nums">{type === "bike" ? speedText(type, 1000, s) : clock(s)}</span>
        </li>
      ))}
    </ol>
  );
}

/** One exercise. Opens to show its route, kilometres, sets and note. */
export function ActivityCard({ act, when, record, onRemove }: { act: Activity; when?: string; record?: string; onRemove?: () => Promise<void> }) {
  const [sure, setSure] = useState(false);
  const [sharing, setSharing] = useState(false);
  // The map only loads once it is wanted.
  const [opened, setOpened] = useState(false);
  const { gps } = act, route = useMemo(() => (gps?.route ? openRoute(gps.route) : []), [gps?.route]);
  const began = gps && new Date(gps.start).toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Manila" });
  return (
    <details className="past" style={{ "--tone": "var(--x2f93d6)" } as React.CSSProperties} onToggle={(e) => { if (e.target !== e.currentTarget) return; setSure(false); setOpened(e.currentTarget.open); }}>
      <summary>
        <span className="icon-plate size-11!"><Icon name={kindOf(act.type).icon} /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium break-words">{nameOf(act)}{when && <span className="text-mist">, {when}</span>}</span>
          <span className="block text-base leading-snug text-mist">{summaryOf(act)}</span>
          {record && <span className="flex items-center gap-1.5 text-base text-gold"><Icon name="record" className="size-4" />{record}</span>}
        </span>
        <Icon name="chevron" className="past-arrow size-5 text-mist" />
      </summary>
      <div className="space-y-3 border-t border-line p-3">
        {opened && route.length > 1 && <RouteMap points={route} label={`The route, ${kmText(act.km!)}`} />}
        {gps && (
          <dl className="space-y-1">
            <div className="flex justify-between gap-4"><dt className="text-mist">Started</dt><dd>{began}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-mist">Average</dt><dd className="tabular-nums">{speedText(act.type, act.km! * 1000, gps.secs)}</dd></div>
            {gps.best1 && gps.splits.length > 1 && act.type !== "bike" && <div className="flex justify-between gap-4"><dt className="text-mist">Fastest km</dt><dd className="tabular-nums">{clock(gps.best1)}</dd></div>}
          </dl>
        )}
        {!!gps?.splits.length && <Splits type={act.type} splits={gps.splits} />}
        {act.sets && <ul>{act.sets.map((s, i) => <li key={i} className="flex justify-between gap-4 py-1"><span className="min-w-0 break-words">{s.name}</span><span className="shrink-0 text-right text-mist tabular-nums">{setText(s)}</span></li>)}</ul>}
        {act.note && act.type !== "other" && <p className="break-words">{act.note}</p>}
        {!gps && !act.sets && (!act.note || act.type === "other") && <p className="text-mist">Entered by hand.</p>}
        {gps && <button type="button" className="btn w-full" onClick={() => setSharing(true)}><Icon name="share" className="size-5" />Share as a picture</button>}
        {sharing && <ShareWalk act={act} route={route} onClose={() => setSharing(false)} />}
        {onRemove && <button type="button" className="text-link" onClick={() => (sure ? void onRemove() : setSure(true))}><Icon name="trash" className="size-5" />{sure ? "Tap again to remove" : "Remove"}</button>}
      </div>
    </details>
  );
}
