"use client";

import { useState } from "react";
import { showsBmi, goalOf } from "@/lib/body";
import type { Hero } from "@/lib/hero";
import { CHAPTERS, storyNow } from "@/lib/story";
import { Lantern } from "./art/lantern";
import { placePicture } from "./art/story-art";
import { Icon } from "./icons";
import { StoryReader } from "./story-reader";
import { Panel } from "./ui";

/** Every chapter on the way up, from the village at the bottom. */
export function StoryRoad({ hero }: { hero: Hero }) {
  const [open, setOpen] = useState<number>();
  const { lit, read, next, ready, left, part } = storyNow(hero);
  const { profile } = hero;
  return (
    <>
      <Panel lit className="space-y-3">
        <div className="flex items-center gap-4">
          <Lantern lit={lit > 0} className="w-14 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-display text-3xl leading-none font-bold tabular-nums">{lit.toLocaleString("en-PH")}</p>
            <p className="mt-1 leading-snug text-mist">{lit === 1 ? "lantern" : "lanterns"} lit, one for each quest you cleared</p>
          </div>
        </div>
        {next && !ready && <><span className="badge-meter" aria-hidden><i style={{ width: `${part * 100}%` }} /></span><p>{left} more {left === 1 ? "quest opens" : "quests open"} chapter {read + 1}.</p></>}
        {ready && <p className="text-gold">Chapter {read + 1} is open.</p>}
        {!next && <p className="text-gold">You have finished the main story. Your lanterns keep burning.</p>}
      </Panel>

      <ol className="story-road">
        {CHAPTERS.map((c, i) => {
          const n = i + 1, done = n <= read, now = n === read + 1 && ready;
          const inside = (
            <>
              <img src={placePicture(c.place)} alt="" draggable={false} loading="lazy" />
              <span className="story-stop-text">
                <span className={`text-base ${now ? "text-gold" : "text-mist"}`}>{now ? `Chapter ${n}, new` : `Chapter ${n}`}</span>
                <span className="font-display text-xl leading-tight font-semibold">{done || now ? c.title : `At ${c.at} lanterns`}</span>
              </span>
              <Icon name={done || now ? "chevron" : "lock"} className={`size-6 shrink-0 ${now ? "text-gold" : "text-mist"}`} />
            </>
          );
          return (
            <li key={n} data-state={done ? "done" : now ? "now" : "locked"}>
              <Lantern lit={done} className="w-9 shrink-0" />
              {done || now ? <button type="button" className="story-stop" aria-label={`Chapter ${n}, ${c.title}${done ? ", read again" : ", new"}`} onClick={() => setOpen(n)}>{inside}</button> : <div className="story-stop">{inside}</div>}
            </li>
          );
        })}
      </ol>
      <p className="text-base text-mist">
        {goalOf(profile) !== "fit" && showsBmi(profile) ? `Your goal of ${profile.goalWeightKg} kg waits at Dawnpeak. ` : ""}The road counts the quests you clear, never the number on the scale. Lanterns stay lit when you miss a day.
      </p>
      {open && <StoryReader key={open} hero={hero} chapter={open} onClose={() => setOpen(undefined)} />}
    </>
  );
}
