"use client";

import Link from "next/link";
import { useState } from "react";
import { CHAPTERS, storyNow } from "@/lib/story";
import { placePicture } from "./art/story-art";
import { useGame } from "./game";
import { Icon } from "./icons";
import { StoryReader } from "./story-reader";

/** The main story on the Quests tab: how far the next chapter is, or the chapter itself. */
export function StoryCard() {
  const { hero } = useGame();
  // Stays on one chapter until it is closed, as finishing it already brings the next.
  const [open, setOpen] = useState<number>();
  const { read, next, ready, left, part } = storyNow(hero);
  const chapter = next ?? CHAPTERS.at(-1)!;
  return (
    <>
      <section aria-labelledby="story-card" className="gate-card story-card" data-ready={ready || undefined}>
        <img src={placePicture(chapter.place)} alt="" draggable={false} className="story-place" />
        <div className="gate-card-text">
          <p className="font-medium text-gold">{ready ? "New chapter" : "Main story"}</p>
          <h2 id="story-card" className="font-display text-xl leading-tight font-bold">{!next ? "Dawnpeak reached" : ready ? chapter.title : `Chapter ${read + 1} is ahead`}</h2>
          {ready ? (
            <div className="mt-2 flex flex-wrap items-center gap-x-4">
              <button type="button" className="btn btn-primary gate-go" onClick={() => setOpen(read + 1)}>Read</button>
              <Link href="/quests/story" transitionTypes={["push"]} className="link-quiet story-all" style={{ marginBlock: 0 }}>All chapters</Link>
            </div>
          ) : (
            <>
              {next && <span className="badge-meter w-full max-w-64" aria-hidden><i style={{ width: `${part * 100}%` }} /></span>}
              <Link href="/quests/story" transitionTypes={["push"]} className="link-quiet story-all" style={{ marginBlock: 0 }}>{next ? `${left} more ${left === 1 ? "quest" : "quests"}` : "Read it again"}<Icon name="chevron" className="size-5" /></Link>
            </>
          )}
        </div>
      </section>
      {open && <StoryReader key={open} hero={hero} chapter={open} onClose={() => setOpen(undefined)} />}
    </>
  );
}
