"use client";

import { signOut } from "firebase/auth";
import Link from "next/link";
import { QuestBoard } from "@/components/quest-board";
import { useHomeRedirect, useSession } from "@/components/session";
import { StatRadar } from "@/components/stat-radar";
import { DoctorNote, paceText, TargetList } from "@/components/targets";
import { Loading, Panel } from "@/components/ui";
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
  const change = Math.round((profile.weightKg - startWeightKg) * 10) / 10;

  return (
    <div className="space-y-4">
      <Panel lit>
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-display text-3xl font-bold break-words">{profile.heroName}</h1>
            <p className="text-mist">{PATHS[profile.path].label}, level {progress.level}</p>
          </div>
          <div className="shrink-0 text-center">
            <p className="font-display text-5xl leading-none font-bold text-glow">{rankFor(progress.level)}</p>
            <p className="mt-1 text-base text-mist">Rank</p>
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-1.5 flex justify-between gap-4 text-base">
            <span>{progress.xp} / {needed} XP</span>
            <span className="text-gold">{progress.gold} gold</span>
          </div>
          <div role="progressbar" aria-label="XP to next level" aria-valuemin={0} aria-valuemax={needed} aria-valuenow={progress.xp} className="h-2.5 bg-line/60">
            <div className="h-full bg-glow" style={{ width: `${(progress.xp / needed) * 100}%` }} />
          </div>
          {upcoming && <p className="mt-1.5 text-base text-mist">Rank {upcoming.rank} opens at level {upcoming.from}.</p>}
        </div>
      </Panel>

      <QuestBoard uid={session.user.uid} hero={session.hero} />

      <Panel className="space-y-4">
        <h2 className="font-display text-xl font-semibold">Stats</h2>
        <StatRadar stats={progress.stats} />
        <p className="text-base text-mist">Every {QUESTS_PER_STAT} quests cleared for a stat raises it by 1.</p>
      </Panel>

      <Panel className="space-y-5">
        <h2 className="font-display text-xl font-semibold">Daily targets</h2>
        <TargetList targets={targets} />
        {targets.seeDoctor && <DoctorNote />}
      </Panel>

      <Panel className="space-y-3">
        <h2 className="font-display text-xl font-semibold">Main quest</h2>
        <p className="font-display text-3xl font-semibold tabular-nums">
          {profile.weightKg} kg <span aria-hidden className="text-mist">→</span><span className="sr-only">to</span> {profile.goalWeightKg} kg
        </p>
        {change !== 0 && <p>{Math.abs(change)} kg {change < 0 ? "down" : "up"} since you started.</p>}
        <p className="text-mist">{paceText(targets)}</p>
      </Panel>

      <div className="flex flex-wrap gap-3 pt-2">
        <Link href="/hero/edit" className="btn flex-1">Edit profile</Link>
        <button className="btn flex-1" onClick={() => signOut(firebase().auth)}>Sign out</button>
      </div>
    </div>
  );
}
