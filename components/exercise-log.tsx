"use client";

import Link from "next/link";
import { useState } from "react";
import { clock, kindOf, kmText, minutesOf, MOVE_REWARD } from "@/lib/activity";
import { useRecorder } from "@/lib/recorder";
import { metersOf, secsOf } from "@/lib/track";
import { ActivityCard } from "./activity-card";
import { useGame } from "./game";
import { Icon } from "./icons";
import { RowLink, Rows } from "./rows";
import { ErrorText, Panel, PanelTitle } from "./ui";
import { useNow } from "./use-now";

/** Today's exercise outside the quests. */
export function ExerciseLog() {
  const { saved, removeActivity } = useGame();
  const { track } = useRecorder();
  const now = useNow(track && !track.pausedAt ? 1000 : 60_000);
  const [error, setError] = useState("");
  // The water panel shows the loading state.
  if (saved === undefined) return null;
  const acts = saved?.acts ?? [], minutes = minutesOf(acts);

  return (
    <Panel className="space-y-4">
      <PanelTitle icon="run" aside={minutes ? <span className="font-display text-lg font-semibold">{minutes} min</span> : undefined}>Exercise</PanelTitle>
      {track && <Rows><RowLink href="/log/record" icon={track.pausedAt ? "pause" : kindOf(track.type).icon} label={`${kindOf(track.type).label}${track.pausedAt ? ", paused" : ""}`} value={`${clock(secsOf(track, now))}, ${kmText(Math.floor(metersOf(track) / 10) / 100)}`} /></Rows>}
      {acts.length > 0
        ? <ul aria-label="Today's exercise" className="space-y-2">{acts.map((a) => <li key={a.id}><ActivityCard act={a} onRemove={() => removeActivity(a.id).catch((e: Error) => setError(e.message))} /></li>)}</ul>
        : !track && <p className="text-mist">Moved outside your quests? It counts too. {MOVE_REWARD.minutes} minutes or more gives {MOVE_REWARD.xp} XP, once a day.</p>}
      <ErrorText>{error}</ErrorText>
      <div className="grid gap-2 min-[360px]:grid-cols-2">
        {!track && <Link href="/log/record" transitionTypes={["push"]} className="btn btn-primary"><Icon name="route" className="size-5" />Record with GPS</Link>}
        <Link href="/log/exercise" transitionTypes={["push"]} className={`btn ${track ? "min-[360px]:col-span-2" : ""}`}><Icon name="add" className="size-5" />Add exercise</Link>
      </div>
    </Panel>
  );
}
