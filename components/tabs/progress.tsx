"use client";

import Link from "next/link";
import { JourneyMap } from "@/components/art/journey-map";
import { BodyStatusPanel } from "@/components/body-status";
import { useGame } from "@/components/game";
import { Rows, RowLink } from "@/components/rows";
import { StatRadar } from "@/components/stat-radar";
import { paceText } from "@/components/targets";
import { Panel, PanelTitle } from "@/components/ui";
import { WeightChart } from "@/components/weight-chart";
import { WorkoutLog } from "@/components/workout-log";
import { goalLabel, goalOf, journeyOf, showsBmi } from "@/lib/body";
import { formatDay } from "@/lib/date";
import { weekStart } from "@/lib/feats";
import { QUESTS_PER_STAT } from "@/lib/quests";

export default function ProgressPage() {
  const { day, hero } = useGame();
  const { profile, progress, targets, startWeightKg, goalFromKg, startedOn } = hero;
  const keeping = goalOf(profile) === "fit";
  const journey = keeping ? 1 : journeyOf(goalFromKg ?? startWeightKg, profile.weightKg, profile.goalWeightKg);
  const change = Math.round((profile.weightKg - startWeightKg) * 10) / 10;

  return (
    <>
      <h1 className="sr-only">Progress</h1>
      <Panel lit className="space-y-3">
        <PanelTitle icon="flag" aside={<Link href="/hero/goal" transitionTypes={["push"]} className="link-quiet">Change</Link>}>{goalLabel(profile)}</PanelTitle>
        <JourneyMap progress={journey} label={keeping ? "At the top: you are keeping your weight" : `${Math.round(journey * 100)}% of the way to your goal weight`} className="w-full" />
        <p className="font-display text-3xl font-semibold tabular-nums">
          {profile.weightKg} kg{!keeping && <> <span aria-hidden className="text-mist">→</span><span className="sr-only">to</span> {profile.goalWeightKg} kg</>}
        </p>
        {change !== 0 && <p>{Math.abs(change)} kg {change < 0 ? "down" : "up"} since you started.</p>}
        <p className="text-mist">{paceText(targets)}</p>
      </Panel>

      <Rows>
        <RowLink href="/progress/report" icon="record" label="Weekly report" value={weekStart(day) === day && startedOn < day ? "Last week is ready" : "This week so far"} />
        <RowLink href="/progress/activities" icon="run" label="Exercise" value="Walks, runs and more" />
        <RowLink href="/progress/calendar" icon="calendar" label="Calendar" value="Look back at any day" />
        {showsBmi(profile) && <RowLink href="/progress/body" icon="tape" label="Body measurements" value={hero.measured?.length ? `Last on ${formatDay(hero.measured.at(-1)!.day)}` : "Waist, chest and more"} />}
      </Rows>

      <BodyStatusPanel />

      <WorkoutLog />

      <WeightChart />

      <Panel className="space-y-4">
        <PanelTitle icon="stats">Stats</PanelTitle>
        <StatRadar stats={progress.stats} />
        <p className="text-base text-mist">Every {QUESTS_PER_STAT} quests cleared for a stat raises it by 1.</p>
      </Panel>
    </>
  );
}
