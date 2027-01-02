"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";
import { useEffects } from "@/lib/effects";
import type { Hero } from "@/lib/hero";
import { play, wakeSound } from "@/lib/sound";
import { aimOf, CAST, CHAPTER_REWARD, CHAPTERS, fill, storyNow } from "@/lib/story";
import { Embers } from "./art/embers";
import { Actor, placePicture } from "./art/story-art";
import { Icon } from "./icons";
import { ErrorText } from "./ui";

/** Letters shown each 30 ms. */
const PACE = 2;

/** One chapter, told line by line. A tap finishes the line, and the next tap goes on. */
export function StoryReader({ hero, chapter: number, onClose }: { hero: Hero; chapter: number; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const effects = useEffects();
  const chapter = CHAPTERS[number - 1];
  // Stays as it was when opened, so the page doesn't change under the reward.
  const [first] = useState(() => number > storyNow(hero).read);
  const [at, setAt] = useState(0);
  const [shown, setShown] = useState(0);
  const [won, setWon] = useState<{ level?: number }>();
  const [leaving, setLeaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => ref.current?.showModal(), []);

  const [who, raw] = chapter.lines[at];
  const text = fill(raw, hero.profile.heroName, aimOf(hero.profile), who);
  const last = at === chapter.lines.length - 1;
  const typing = effects && shown < text.length;
  // While nobody speaks, the last one to do so stays in the back.
  const actor = who || chapter.lines.slice(0, at).findLast(([w]) => w)?.[0];

  useEffect(() => {
    if (!typing) return;
    const timer = setTimeout(() => setShown((n) => n + PACE), 30);
    return () => clearTimeout(timer);
  }, [typing, shown]);

  function close() {
    setLeaving(true);
    setTimeout(() => ref.current?.close(), matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 220);
  }
  function go(to: number) {
    setAt(to);
    setShown(0);
  }
  async function next() {
    if (typing) return setShown(text.length);
    if (!last) return go(at + 1);
    if (!first) return close();
    wakeSound();
    setBusy(true);
    setError("");
    try {
      const { level, leveledUp } = await api<{ level: number; leveledUp: boolean }>("/api/story", { method: "POST", body: { chapter: number } });
      setWon(leveledUp ? { level } : {});
      play("win");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog ref={ref} onClose={onClose} onCancel={(e) => { e.preventDefault(); close(); }} aria-labelledby="story-title" className={`sheet story ${leaving ? "sheet-leaving" : ""}`}>
      <div className="story-page">
        <div className="sheet-head">
          <div className="min-w-0 flex-1">
            <p className="text-base leading-tight text-gold">Chapter {number}</p>
            <h2 id="story-title" className="truncate font-display text-xl leading-tight font-semibold">{chapter.title}</h2>
          </div>
          <button type="button" className="sheet-nav" aria-label="Close" onClick={close}><Icon name="close" /></button>
        </div>

        <div className="story-stage" data-won={won ? true : undefined}>
          <img src={placePicture(chapter.place)} alt="" draggable={false} className="story-place" />
          <Embers count={won ? 50 : 18} burst={won ? 1 : 0} from={[0.5, 0.5]} color="#ffcb5c" className="absolute inset-0 size-full" />
          {!won && actor && <div key={actor} className="story-actor" data-who={actor} data-quiet={who ? undefined : true}><Actor who={actor} path={hero.profile.path} /></div>}
          {won && (
            <div role="status" className="story-won">
              <p className="level-title font-display text-4xl font-bold">Chapter {number} complete</p>
              {won.level && <p className="font-display text-xl font-semibold text-gold">You reached level {won.level}.</p>}
            </div>
          )}
        </div>

        {won ? (
          <div className="story-box gate-loot space-y-3">
            <ul className="grid grid-cols-2 gap-2 text-center">
              <li className="readout"><Icon name="stats" className="mx-auto size-8 text-glow" /><span className="font-display text-2xl font-bold">+{CHAPTER_REWARD.xp} XP</span></li>
              <li className="readout"><Icon name="gold" className="mx-auto size-8 text-gold" /><span className="font-display text-2xl font-bold">+{CHAPTER_REWARD.gold} gold</span></li>
            </ul>
            <p className="text-center text-mist">{CHAPTERS[number] ? `The next chapter opens at ${CHAPTERS[number].at} lanterns.` : "You have finished the main story."}</p>
            <button type="button" className="btn btn-primary w-full" onClick={close}>Done</button>
          </div>
        ) : (
          <div className="story-box" onClick={(e) => { if (!(e.target as HTMLElement).closest("button") && !(last && first && !typing)) next(); }}>
            {who && <p className="story-name">{CAST[who] || hero.profile.heroName}</p>}
            <p className={`story-text ${who ? "" : "story-aside"}`} aria-live="polite"><span>{effects ? text.slice(0, shown) : text}</span>{effects && <span className="opacity-0">{text.slice(shown)}</span>}</p>
            <ErrorText>{error}</ErrorText>
            <div className="flex items-center gap-3">
              <button type="button" className="sheet-nav" aria-label="Previous line" disabled={!at} onClick={() => go(at - 1)}><Icon name="back" /></button>
              <span className="story-dots" role="img" aria-label={`Line ${at + 1} of ${chapter.lines.length}`}><i style={{ width: `${((at + 1) / chapter.lines.length) * 100}%` }} /></span>
              <button type="button" className={`btn btn-primary ${last ? "" : "min-w-28"}`} disabled={busy} onClick={next}>{!last ? "Next" : !first ? "Close" : busy ? "Saving…" : "Finish chapter"}</button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
