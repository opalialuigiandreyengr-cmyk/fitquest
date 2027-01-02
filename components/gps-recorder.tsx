"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { clock, GPS_TYPES, kindOf, kmText, speedText, type ActivityType } from "@/lib/activity";
import { today } from "@/lib/date";
import type { Hero } from "@/lib/hero";
import { clearTrack, pause, resume, startTrack, useRecorder, type Signal } from "@/lib/recorder";
import { wakeSound } from "@/lib/sound";
import { endOf, finishTrack, lately, metersOf, secsOf, simpler, splitsOf, type Track } from "@/lib/track";
import { Splits } from "./activity-card";
import { saveActivity } from "./exercise-form";
import { Icon } from "./icons";
import { RouteMap } from "./route-map";
import { ErrorText, Panel, PanelTitle } from "./ui";
import { useDays } from "./use-days";
import { useNow } from "./use-now";

const SIGNALS: Record<Signal, string> = {
  off: "", finding: "Finding you. Stand outside for a moment.", good: "GPS is good", weak: "Weak GPS. Distance waits until it's better.",
  denied: "FitQuest isn't allowed to use your location.", missing: "This device has no GPS for web apps.",
};

export function GpsRecorder({ uid, hero }: { uid: string; hero: Hero }) {
  const { track, signal } = useRecorder();
  const [review, setReview] = useState(false);
  if (!track) return <Ready hero={hero} signal={signal} />;
  return review && track.pausedAt ? <Review uid={uid} hero={hero} track={track} onBack={() => setReview(false)} /> : <Live track={track} signal={signal} onFinish={() => { pause(); setReview(true); }} />;
}

function Ready({ hero, signal }: { hero: Hero; signal: Signal }) {
  const [type, setType] = useState<ActivityType>("walk");
  return (
    <>
      <Panel lit className="space-y-4">
        <PanelTitle icon="route">What will you do?</PanelTitle>
        <div role="group" aria-label="Kind of exercise" className="grid grid-cols-2 gap-2">
          {GPS_TYPES.map((t) => <button key={t} type="button" className="kind min-h-24!" aria-pressed={type === t} onClick={() => setType(t)}><Icon name={kindOf(t).icon} className="size-10" />{kindOf(t).label}</button>)}
        </div>
        {(signal === "denied" || signal === "missing") && (
          <div role="alert" className="space-y-2">
            <p className="text-alert">{SIGNALS[signal]}</p>
            {signal === "denied" && <p>On an iPhone, open Settings, Privacy & Security, Location Services. Turn it on, tap Safari Websites, and choose While Using the App. Then close FitQuest, reopen it, and tap Allow when it asks.</p>}
          </div>
        )}
        <button type="button" className="btn btn-primary w-full" onClick={() => { wakeSound(); startTrack(type); }}><Icon name="play" className="size-5" />Start {kindOf(type).label.toLowerCase()}</button>
      </Panel>
      <Panel className="space-y-3">
        <PanelTitle icon="shield">Before you go</PanelTitle>
        <ul className="list-disc space-y-2 pl-5">
          <li><strong>Keep FitQuest open with the screen on.</strong> Phones stop giving GPS to web apps once they lock. FitQuest keeps the screen awake for you.</li>
          <li>If it does lock, just reopen FitQuest. It carries on, and joins the gap with a straight line.</li>
          <li>Watch the road, not the screen.</li>
          {hero.profile.healthFlags.length > 0 && <li>Go at a pace where you can still talk. Stop if you feel chest pain, dizzy or unwell.</li>}
        </ul>
        <p className="text-base text-mist">Your route is saved only in your own account, and you can leave it out when you finish. To draw the streets, FitQuest asks OpenFreeMap, a free open-source map, for the area around you. Your route and your name are not sent.</p>
      </Panel>
    </>
  );
}

const Figure = ({ label, value, big }: { label: string; value: string; big?: boolean }) => (
  <div className="readout flex flex-col-reverse justify-end px-2! text-center">
    <dt className="text-base leading-snug text-mist">{label}</dt>
    <dd className={`font-display leading-tight font-bold tabular-nums ${big ? "text-5xl" : "text-xl whitespace-nowrap min-[360px]:text-2xl"}`}>{value}</dd>
  </div>
);
const Totals = ({ track, secs, now }: { track: Track; secs: number; now?: number }) => {
  const meters = metersOf(track), recent = now === undefined ? null : lately(track, now), bike = track.type === "bike";
  return (
    <dl className="grid grid-cols-2 gap-2">
      <div className="col-span-2 grid"><Figure big label="kilometres" value={(Math.floor(meters / 10) / 100).toFixed(2)} /></div>
      {recent
        ? <><Figure label="Time" value={clock(secs)} /><Figure label={bike ? "Speed now" : "Pace now"} value={track.pausedAt ? "Paused" : speedText(track.type, recent.m, recent.secs)} /></>
        : <><Figure label="Time" value={clock(secs)} /><Figure label={bike ? "Average speed" : "Average pace"} value={speedText(track.type, meters, secs)} /></>}
    </dl>
  );
};

function Live({ track, signal, onFinish }: { track: Track; signal: Signal; onFinish: () => void }) {
  const now = useNow(1000), secs = secsOf(track, now), paused = !!track.pausedAt;
  const line = useMemo(() => simpler(track.spots, 3), [track.spots]);
  const splits = useMemo(() => splitsOf(track.spots), [track.spots]);
  return (
    <>
      <Panel lit className="space-y-4">
        <PanelTitle icon={kindOf(track.type).icon} aside={paused ? <span className="text-gold">Paused</span> : undefined}>{kindOf(track.type).label}</PanelTitle>
        <Totals track={track} secs={secs} now={now} />
        <p role="status" className={`flex items-center gap-2 ${signal === "good" ? "text-glow" : signal === "denied" || signal === "missing" ? "text-alert" : "text-mist"}`}>
          <Icon name={paused ? "pause" : "route"} className="size-5" />{paused ? (signal === "denied" ? SIGNALS.denied : "The time has stopped. Carry on when you're ready.") : SIGNALS[signal]}
        </p>
        <div className="grid grid-cols-2 gap-2">
          {paused
            ? <button type="button" className="btn" onClick={() => { wakeSound(); resume(); }}><Icon name="play" className="size-5" />Carry on</button>
            : <button type="button" className="btn" onClick={pause}><Icon name="pause" className="size-5" />Pause</button>}
          <button type="button" className="btn btn-primary" onClick={onFinish}><Icon name="flag" className="size-5" />Finish</button>
        </div>
      </Panel>
      <div className="panel overflow-clip"><RouteMap points={line} live label={track.spots.length ? "Your route so far" : "Waiting for your first place"} /></div>
      {splits.length > 0 && <Panel className="space-y-3"><PanelTitle icon="flag">Each kilometre</PanelTitle><Splits type={track.type} splits={splits} /></Panel>}
      {!paused && <p className="text-base text-mist">Keep this open with the screen on. Turn the brightness down to save battery.</p>}
    </>
  );
}

function Review({ uid, hero, track, onBack }: { uid: string; hero: Hero; track: Track; onBack: () => void }) {
  const router = useRouter();
  const [withRoute, setWithRoute] = useState(true);
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const day = today(), { days } = useDays(uid, day, day);
  const at = track.pausedAt!, { secs, idle } = endOf(track, at);
  const act = useMemo(() => finishTrack(track, at, withRoute), [track, at, withRoute]);
  const line = useMemo(() => simpler(track.spots, 3), [track.spots]);

  async function save() {
    if (!act) return;
    setBusy(true);
    setError("");
    try {
      await saveActivity(hero, days?.[day] ?? null, act);
      clearTrack();
      router.push("/log", { transitionTypes: ["pop"] });
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  return (
    <>
      <Panel lit className="space-y-4">
        <PanelTitle icon="flag">{act ? "Well done!" : "Too short to save"}</PanelTitle>
        {act
          ? <Totals track={track} secs={secs} />
          : <p>This one is under a minute, or GPS saw less than 50 metres. Carry on, or throw it away. You can also add it by hand with Add exercise in the Log tab.</p>}
        {idle && <p className="text-base text-mist">You stayed in one place at the end, so the time stops where you stopped moving.</p>}
        {!!track.blind && <p className="text-base text-mist">GPS was away for about {Math.max(1, Math.round(track.blind / 60))} min, so that part is a straight line and may be shorter than what you really did.</p>}
        {act && (
          <label className="switch-row">
            <span className="flex-1"><span className="block font-medium">Save the route too</span><span className="block text-base text-mist">Only you can see it.</span></span>
            <input type="checkbox" role="switch" className="switch" checked={withRoute} onChange={(e) => setWithRoute(e.target.checked)} />
          </label>
        )}
        <ErrorText>{error}</ErrorText>
        {act && <button type="button" className="btn btn-primary w-full" disabled={busy} onClick={save}>{busy ? "Saving…" : `Save ${kindOf(track.type).label.toLowerCase()}, ${kmText(act.km!)}`}</button>}
        <div className="flex flex-wrap justify-between gap-x-4">
          <button type="button" className="text-link" disabled={busy} onClick={() => { onBack(); resume(); }}>Carry on recording</button>
          <button type="button" className="text-link" disabled={busy} onClick={() => (sure ? clearTrack() : setSure(true))}>{sure ? "Tap again to throw away" : "Throw away"}</button>
        </div>
      </Panel>
      {act && withRoute && <div className="panel overflow-clip"><RouteMap points={line} label={`The route, ${kmText(act.km!)}`} /></div>}
      {!!act?.gps?.splits.length && <Panel className="space-y-3"><PanelTitle icon="flag">Each kilometre</PanelTitle><Splits type={track.type} splits={act.gps.splits} /></Panel>}
    </>
  );
}
