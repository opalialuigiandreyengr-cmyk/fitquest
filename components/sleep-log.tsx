"use client";

import { useState } from "react";
import { isLikely, sleepMinutes, sleepNote, sleepText } from "@/lib/sleep";
import { NightDial } from "./art/night-dial";
import { useGame } from "./game";
import { Icon } from "./icons";
import { ErrorText, Field, Panel, PanelTitle } from "./ui";

/** Last night's bedtime and waking time. Starts from the times in the profile. */
export function SleepLog() {
  const { hero, saved, saveSleep } = useGame();
  const [draft, setDraft] = useState<{ bed?: string; wake?: string }>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // The water panel shows the loading state.
  if (saved === undefined) return null;

  const logged = saved?.sleep;
  const bed = draft.bed ?? logged?.bed ?? hero.profile.sleepTime, wake = draft.wake ?? logged?.wake ?? hero.profile.wakeTime;
  const minutes = bed && wake ? sleepMinutes(bed, wake) : 0;
  const same = logged?.bed === bed && logged.wake === wake;

  const change = (patch: typeof draft) => { setDraft({ ...draft, ...patch }); setError(""); };
  async function send(times: { bed: string; wake: string } | null) {
    setBusy(true);
    setError("");
    try {
      await saveSleep(times);
      setDraft({});
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!bed || !wake) return setError("Enter when you went to bed and when you woke up.");
    if (!isLikely(minutes)) return setError(`That makes ${sleepText(minutes)}. Check AM and PM.`);
    send({ bed, wake });
  }

  return (
    <Panel className="space-y-4">
      <PanelTitle icon="sleep" aside={logged && same ? <span className="flex items-center gap-1.5 text-gold"><Icon name="check" className="size-5" />Saved</span> : undefined}>Last night&apos;s sleep</PanelTitle>
      <NightDial bed={bed || "00:00"} wake={wake || "00:00"} minutes={minutes} label={sleepText(minutes)} className="mx-auto w-52" />
      <form onSubmit={submit} noValidate className="space-y-4">
        <div className="grid gap-3 *:min-w-0 min-[360px]:grid-cols-2">
          <Field label="Went to bed" type="time" value={bed} onChange={(e) => change({ bed: e.target.value })} />
          <Field label="Woke up" type="time" value={wake} onChange={(e) => change({ wake: e.target.value })} />
        </div>
        <p role="status" className={same && minutes >= 420 ? "text-gold" : "text-mist"}>
          {logged && same ? sleepNote(logged.minutes) : "Set your times, then save. Sleeping 7 hours clears the sleep quest."}
        </p>
        <ErrorText>{error}</ErrorText>
        {!(logged && same) && <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Saving…" : logged ? "Update my sleep" : "Save my sleep"}</button>}
      </form>
      {logged && same && <button type="button" className="text-link" disabled={busy} onClick={() => send(null)}>{busy ? "Removing…" : "Remove this night"}</button>}
    </Panel>
  );
}
