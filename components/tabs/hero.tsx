"use client";

import { HunterPortrait } from "@/components/art/hunter-portrait";
import { RankCrest } from "@/components/art/rank-crest";
import { TitleRibbon } from "@/components/badges";
import { BodyStatusPanel } from "@/components/body-status";
import { useGame } from "@/components/game";
import { GoalPanel } from "@/components/goal-panel";
import { Icon } from "@/components/icons";
import { RowLink, Rows } from "@/components/rows";
import { DoctorNote, TargetList } from "@/components/targets";
import { Panel, PanelTitle } from "@/components/ui";
import { XpMeter } from "@/components/xp-meter";
import { ALL_BADGES, earnedBadges, newBadges, titleOf } from "@/lib/badges";
import { nextRank, rankFor, xpToNext } from "@/lib/game";
import { PATHS } from "@/lib/profile";

export default function HeroPage() {
  const { hero } = useGame();
  const { profile, progress, targets } = hero;
  const title = titleOf(hero), fresh = newBadges(hero).length;
  const upcoming = nextRank(progress.level);

  return (
    <>
      <Panel lit>
        <HunterPortrait path={profile.path} progress={progress.xp / xpToNext(progress.level)} live className="mx-auto w-60" />
        <div className="mt-2 mb-5 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-display text-3xl leading-tight font-bold break-words">{profile.heroName}</h1>
            {title && <div className="mt-1"><TitleRibbon>{title}</TitleRibbon></div>}
            <p className="mt-1 flex items-center gap-2 text-mist">
              <Icon name={profile.path} className="size-5 text-glow" />{PATHS[profile.path].label}, level {progress.level}
            </p>
          </div>
          <RankCrest rank={rankFor(progress.level)} className="w-24 shrink-0" />
        </div>
        <XpMeter progress={progress} />
        {upcoming && <p className="mt-2 text-base text-mist">Rank {upcoming.rank} opens at level {upcoming.from}.</p>}
      </Panel>

      <Rows>
        <RowLink href="/hero/badges" icon="medal" label="Badges and titles" value={fresh ? `${fresh} new` : `${earnedBadges(hero).length} of ${ALL_BADGES.length}`} />
        <RowLink href="/hero/shop" icon="shop" label="Rewards shop" value={`${progress.gold.toLocaleString("en-PH")} gold`} />
      </Rows>

      <GoalPanel />

      <BodyStatusPanel />

      <Panel className="space-y-5">
        <PanelTitle icon="target">Daily targets</PanelTitle>
        <TargetList targets={targets} />
        {targets.seeDoctor && <DoctorNote />}
      </Panel>

      <Rows>
        <RowLink href="/hero/edit" icon="edit" label="Edit profile" />
        <RowLink href="/settings" icon="settings" label="Settings" />
      </Rows>
    </>
  );
}
