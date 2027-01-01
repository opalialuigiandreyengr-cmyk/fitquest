"use client";

import Link from "next/link";
import { rankFor, xpToNext } from "@/lib/game";
import { HunterPortrait } from "./art/hunter-portrait";
import { RankCrest } from "./art/rank-crest";
import { useGame } from "./game";
import { openTab } from "./tabs";
import { XpMeter } from "./xp-meter";

/** Compact hero summary for the top of the action tabs. */
export function StatusStrip() {
  const { profile, progress } = useGame().hero;
  return (
    <header className="flex items-center gap-3">
      <Link href="/hero" prefetch={false} onClick={(e) => { e.preventDefault(); openTab("/hero"); }} aria-label="Open hero" className="shrink-0">
        <HunterPortrait path={profile.path} progress={progress.xp / xpToNext(progress.level)} className="w-22" />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-display text-lg leading-tight font-semibold">{profile.heroName}</p>
            <p className="text-base leading-tight text-mist">Level {progress.level}</p>
          </div>
          <RankCrest rank={rankFor(progress.level)} className="w-14 shrink-0" />
        </div>
        <XpMeter progress={progress} />
      </div>
    </header>
  );
}
