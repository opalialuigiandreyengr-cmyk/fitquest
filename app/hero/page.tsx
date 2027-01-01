"use client";

import { signOut } from "firebase/auth";
import Link from "next/link";
import { HunterPortrait } from "@/components/art/hunter-portrait";
import { JourneyMap } from "@/components/art/journey-map";
import { RankCrest } from "@/components/art/rank-crest";
import { Icon } from "@/components/icons";
import { QuestBoard } from "@/components/quest-board";
import { useHomeRedirect, useSession } from "@/components/session";
import { StatRadar } from "@/components/stat-radar";
import { DoctorNote, paceText, TargetList } from "@/components/targets";
import { Loading, Panel, PanelTitle } from "@/components/ui";
import { firebase } from "@/lib/client";
import { nextRank, rankFor, xpToNext } from "@/lib/game";
import { PATHS } from "@/lib/profile";
import { QUESTS_PER_STAT } from "@/lib/quests";

export default function HeroPage() {
  const session = useSession();
  useHomeRedirect("ready");
  if (session.status !== "ready") return <Loading />;

  const { profile, progress, targets, startWeightKg } = session.hero;
  const needed = xpToNext(progress.level);
  const upcoming = nextRank(progress.level);
  const toLose = startWeightKg - profile.goalWeightKg;
  const journey = toLose ? Math.min(1, Math.max(0, (startWeightKg - profile.weightKg) / toLose)) : 1;
  const change = Math.round((profile.weightKg - startWeightKg) * 10) / 10;

  return (
    <div className="space-y-4">
      <Panel lit>
        <div className="flex items-center gap-4">
          <HunterPortrait path={profile.path} progress={progress.xp / needed} className="-ml-2 w-40 shrink-0 sm:w-48" />
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-2xl leading-tight font-bold break-words sm:text-3xl">{profile.heroName}</h1>
            <p className="mt-1 flex items-center gap-2 text-mist">
              <Icon name={profile.path} className="size-5 text-glow" />{PATHS[profile.path].label}, level {progress.level}
            </p>
            <RankCrest rank={rankFor(progress.level)} className="mt-2 -ml-3 w-28" />
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-1.5 flex justify-between gap-4 text-base">
            <span>{progress.xp} / {needed} XP</span>
            <span className="flex items-center gap-1.5 text-gold"><Icon name="gold" className="size-5" />{progress.gold} gold</span>
          </div>
          <div role="progressbar" aria-label="XP to next level" aria-valuemin={0} aria-valuemax={needed} aria-valuenow={progress.xp} className="xp-bar">
            <div style={{ width: `${(progress.xp / needed) * 100}%` }} />
          </div>
          {upcoming && <p className="mt-1.5 text-base text-mist">Rank {upcoming.rank} opens at level {upcoming.from}.</p>}
        </div>
      </Panel>

      <QuestBoard uid={session.user.uid} hero={session.hero} />

      <Panel className="space-y-4">
        <PanelTitle icon="stats">Stats</PanelTitle>
        <StatRadar stats={progress.stats} />
        <p className="text-base text-mist">Every {QUESTS_PER_STAT} quests cleared for a stat raises it by 1.</p>
      </Panel>

      <Panel className="space-y-5">
        <PanelTitle icon="target">Daily targets</PanelTitle>
        <TargetList targets={targets} />
        {targets.seeDoctor && <DoctorNote />}
      </Panel>

      <Panel className="space-y-3">
        <PanelTitle icon="flag">Main quest</PanelTitle>
        <JourneyMap progress={journey} label={`${Math.round(journey * 100)}% of the way to your goal weight`} className="w-full" />
        <p className="font-display text-3xl font-semibold tabular-nums">
          {profile.weightKg} kg <span aria-hidden className="text-mist">→</span><span className="sr-only">to</span> {profile.goalWeightKg} kg
        </p>
        {change !== 0 && <p>{Math.abs(change)} kg {change < 0 ? "down" : "up"} since you started.</p>}
        <p className="text-mist">{paceText(targets)}</p>
      </Panel>

      <div className="flex flex-wrap gap-3 pt-2">
        <Link href="/hero/edit" className="btn flex-1"><Icon name="edit" className="size-5" />Edit profile</Link>
        <button className="btn flex-1" onClick={() => signOut(firebase().auth)}><Icon name="exit" className="size-5" />Sign out</button>
      </div>
    </div>
  );
}
