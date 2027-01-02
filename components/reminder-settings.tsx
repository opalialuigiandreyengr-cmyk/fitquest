"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/client";
import { fastingBlock } from "@/lib/fasting";
import type { Hero } from "@/lib/hero";
import { isOnHere, support, turnOff, turnOn } from "@/lib/push";
import { canNudgeWater, DEFAULTS, goodTime, type Reminders } from "@/lib/reminders";
import { SignalBell } from "./art/signal-bell";
import { ErrorText, Field, Panel, PanelTitle, Skeleton } from "./ui";

/** An on and off switch, with words that say what it does. */
function Switch({ label, hint, on, disabled, onChange }: { label: string; hint: string; on: boolean; disabled?: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="switch-row">
      <span className="min-w-0 flex-1"><span className="block font-medium">{label}</span><span className="block text-base leading-snug text-mist">{hint}</span></span>
      <input type="checkbox" role="switch" aria-label={label} className="switch" checked={on} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

type Server = { key: string; ran: number };

export function ReminderSettings({ hero }: { hero: Hero }) {
  const [server, setServer] = useState<Server>();
  const [here, setHere] = useState<boolean>();
  const [can] = useState(support);
  const [blocked, setBlocked] = useState(() => can === "ok" && Notification.permission === "denied");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [news, setNews] = useState("");
  /** Which panel the last answer belongs to. */
  const [below, setBelow] = useState(false);
  // A switch moves at once, and goes back if it couldn't be saved.
  const [moving, setMoving] = useState<Partial<Reminders>>({});
  const saved: Reminders = { ...DEFAULTS, ...hero.reminders, ...moving };
  const [time, setTime] = useState(saved.questsAt);

  const load = useCallback(async () => {
    setError("");
    try {
      // The key has to be here before the tap, because iPhones only ask for permission right after one.
      const [s, h] = await Promise.all([api<Server>("/api/reminders"), isOnHere().catch(() => false)]);
      setServer(s);
      setHere(h);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);
  useEffect(() => { if (can === "ok") load(); }, [can, load]);
  // Coming back from the phone's own settings.
  useEffect(() => {
    if (can !== "ok") return;
    const look = () => setBlocked(Notification.permission === "denied");
    document.addEventListener("visibilitychange", look);
    return () => document.removeEventListener("visibilitychange", look);
  }, [can]);

  async function run(what: string, work: () => Promise<unknown>, done = "") {
    setBusy(what);
    setBelow(what === "save");
    setError("");
    setNews("");
    try {
      await work();
      setNews(done);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBlocked(Notification.permission === "denied");
      setBusy("");
    }
  }
  const save = (change: Partial<Reminders>) => {
    const { on: _, ...reminders } = { ...saved, ...change };
    setMoving(change);
    return run("save", () => api("/api/reminders", { method: "PUT", body: { reminders } }), "Saved.").then(() => setMoving({}));
  };

  if (can !== "ok") {
    return (
      <Panel lit className="space-y-3 text-center">
        <SignalBell on={false} className="mx-auto w-48" />
        <p>{can === "install" ? "On an iPhone, reminders only work from the app on your Home Screen. Tap Share in Safari, then Add to Home Screen, and open FitQuest from there." : "This browser can't show reminders. On an iPhone you need iOS 16.4 or newer."}</p>
      </Panel>
    );
  }
  if (!server || here === undefined) return <Panel>{error ? <><ErrorText>{error}</ErrorText><button type="button" className="btn mt-3 w-full" onClick={load}>Try again</button></> : <Skeleton label="Loading reminders" />}</Panel>;

  const on = here && !blocked && saved.on;
  const late = server.ran > 0 && Date.now() - server.ran > 2 * 3_600_000;
  const answer = <><ErrorText>{error}</ErrorText>{news && <p role="status" className="text-glow">{news}</p>}</>;
  return (
    <>
      <Panel lit className="space-y-4 text-center">
        <SignalBell on={on} className="mx-auto w-52" />
        <p role="status">{on ? "Reminders are on for this phone." : blocked ? "Notifications are blocked for FitQuest. On an iPhone, open Settings, Notifications, FitQuest, and turn on Allow Notifications. Then come back here." : "A gentle nudge when it helps, and never at night. Your phone will ask you to allow it."}</p>
        {on ? (
          <button type="button" className="btn btn-primary w-full" disabled={!!busy} onClick={() => run("test", async () => {
            const phone = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
            await api("/api/reminders", { method: "POST", body: { endpoint: phone?.endpoint } });
          }, "Sent. It should show up in a few seconds.")}>{busy === "test" ? "Sending…" : "Send a test"}</button>
        ) : !blocked && (
          <button type="button" className="btn btn-primary w-full" disabled={!!busy} onClick={() => run("on", async () => { await turnOn(server.key, saved); setHere(true); })}>{busy === "on" ? "Turning on…" : "Turn on reminders"}</button>
        )}
        {!below && answer}
        {late && on && <p className="text-base text-gold">Reminders are running late today. They should catch up by themselves.</p>}
        {on && <button type="button" className="text-link" disabled={!!busy} onClick={() => run("off", async () => { await turnOff(); setHere(false); })}>{busy === "off" ? "Turning off…" : "Turn off on this phone"}</button>}
      </Panel>

      {on && (
        <Panel className="space-y-2">
          <PanelTitle icon="bell">What to send</PanelTitle>
          <div className="divide-y divide-line">
            <div className="pb-3">
              <Switch label="Daily quests" hint="Only if today doesn't count for your streak yet." on={saved.quests} disabled={!!busy} onChange={(quests) => save({ quests })} />
              {saved.quests && (
                <form className="flex items-end gap-3" noValidate onSubmit={(e) => { e.preventDefault(); if (goodTime(time)) save({ questsAt: time }); else { setNews(""); setBelow(true); setError("Choose a time from 7 AM to 9:30 PM."); } }}>
                  <div className="min-w-0 flex-1"><Field label="Remind me at" type="time" value={time} onChange={(e) => setTime(e.target.value)} /></div>
                  <button className="btn" disabled={!!busy || time === saved.questsAt}>Save</button>
                </form>
              )}
            </div>
            {canNudgeWater(hero.profile) && <Switch label="Water" hint="At 10 AM, 2 PM and 5 PM, only if you're behind." on={saved.water} disabled={!!busy} onChange={(water) => save({ water })} />}
            {!fastingBlock(hero.profile) && <Switch label="Fasting timer" hint="When your fast is done. At night, it waits until 7 AM." on={saved.fast} disabled={!!busy} onChange={(fast) => save({ fast })} />}
          </div>
          {below && answer}
          <p className="text-base text-mist">Reminders can come up to half an hour late. Nothing is sent from 10 PM to 7 AM, and they never show your weight or food.</p>
        </Panel>
      )}
    </>
  );
}
