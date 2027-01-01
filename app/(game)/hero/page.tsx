"use client";

import { signOut } from "firebase/auth";
import Link from "next/link";
import { HunterPortrait } from "@/components/art/hunter-portrait";
import { RankCrest } from "@/components/art/rank-crest";
import { useGame } from "@/components/game";
import { Icon } from "@/components/icons";
import { DoctorNote, TargetList } from "@/components/targets";
import { Panel, PanelTitle } from "@/components/ui";
import { XpMeter } from "@/components/xp-meter";
import { firebase } from "@/lib/client";
import { nextRank, rankFor, xpToNext } from "@/lib/game";
import { PATHS } from "@/lib/profile";

export default function HeroPage() {
  const { profile, progress, targets } = useGame().hero;
  const upcoming = nextRank(progress.level);

  return (
    <>
      <Panel lit>
        <HunterPortrait path={profile.path} progress={progress.xp / xpToNext(progress.level)} className="mx-auto w-60" />
        <div className="mt-2 mb-5 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-display text-3xl leading-tight font-bold break-words">{profile.heroName}</h1>
            <p className="mt-1 flex items-center gap-2 text-mist">
              <Icon name={profile.path} className="size-5 text-glow" />{PATHS[profile.path].label}, level {progress.level}
            </p>
          </div>
          <RankCrest rank={rankFor(progress.level)} className="w-24 shrink-0" />
        </div>
        <XpMeter progress={progress} />
        {upcoming && <p className="mt-2 text-base text-mist">Rank {upcoming.rank} opens at level {upcoming.from}.</p>}
      </Panel>

      <Panel className="space-y-5">
        <PanelTitle icon="target">Daily targets</PanelTitle>
        <TargetList targets={targets} />
        {targets.seeDoctor && <DoctorNote />}
      </Panel>

      <div className="grid grid-cols-2 gap-3 pt-2">
        <Link href="/hero/edit" className="btn px-3!"><Icon name="edit" className="size-5" />Edit profile</Link>
        <Link href="/settings" className="btn px-3!"><Icon name="settings" className="size-5" />Settings</Link>
        <button className="btn col-span-2" onClick={() => signOut(firebase().auth)}><Icon name="exit" className="size-5" />Sign out</button>
      </div>
    </>
  );
}
