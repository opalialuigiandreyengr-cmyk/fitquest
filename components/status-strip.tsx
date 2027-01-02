"use client";

import Link from "next/link";
import { titleOf } from "@/lib/badges";
import { rankFor, xpToNext } from "@/lib/game";
import { HunterPortrait } from "./art/hunter-portrait";
import night from "./art/pictures/night.webp";
import { RankCrest } from "./art/rank-crest";
import { useGame } from "./game";
import { Icon } from "./icons";
import { streakToday } from "./streak-panel";
import { openTab } from "./tabs";
import { XpMeter } from "./xp-meter";

/** Compact hero summary for the top of the action tabs. */
export function StatusStrip() {
  const { day, saved, isDone, hero } = useGame();
  const { profile, progress } = hero;
  const title = titleOf(hero);
  const streak = saved === undefined ? undefined : streakToday(hero, day, saved, isDone);
  return (
    <header className="hero-banner flex items-center gap-3">
      <img src={night.src} alt="" draggable={false} className="hero-sky" />
      <Link href="/hero" prefetch={false} onClick={(e) => { e.preventDefault(); openTab("/hero"); }} aria-label="Open hero" className="shrink-0">
        <HunterPortrait path={profile.path} progress={progress.xp / xpToNext(progress.level)} className="w-22" />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-center justify-between gap-2">
          <div className="min-w-0">
            {title && <p className="truncate text-base leading-tight font-medium text-gold">{title}</p>}
            <p className="truncate font-display text-lg leading-tight font-semibold">{profile.heroName}</p>
            <p className="flex items-center gap-3 text-base leading-tight text-mist">
              Level {progress.level}
              {!!streak?.count && <span className={`flex items-center gap-1 ${streak.counted ? "text-gold" : ""}`}><Icon name="flame" className="size-5" />{streak.count}<span className="sr-only">-day streak</span></span>}
            </p>
          </div>
          <RankCrest rank={rankFor(progress.level)} className="w-14 shrink-0" />
        </div>
        <XpMeter progress={progress} />
      </div>
    </header>
  );
}
