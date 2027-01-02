"use client";

import { JourneyMap } from "@/components/art/journey-map";
import { useGame } from "@/components/game";
import { StatRadar } from "@/components/stat-radar";
import { paceText } from "@/components/targets";
import { Panel, PanelTitle } from "@/components/ui";
import { WeightChart } from "@/components/weight-chart";
import { WorkoutLog } from "@/components/workout-log";
import { QUESTS_PER_STAT } from "@/lib/quests";

export default function ProgressPage() {
  const { profile, progress, targets, startWeightKg } = useGame().hero;
  const toLose = startWeightKg - profile.goalWeightKg;
  const journey = toLose ? Math.min(1, Math.max(0, (startWeightKg - profile.weightKg) / toLose)) : 1;
  const change = Math.round((profile.weightKg - startWeightKg) * 10) / 10;

  return (
    <>
      <h1 className="sr-only">Progress</h1>
      <Panel lit className="space-y-3">
        <PanelTitle icon="flag">Main quest</PanelTitle>
        <JourneyMap progress={journey} label={`${Math.round(journey * 100)}% of the way to your goal weight`} className="w-full" />
        <p className="font-display text-3xl font-semibold tabular-nums">
          {profile.weightKg} kg <span aria-hidden className="text-mist">→</span><span className="sr-only">to</span> {profile.goalWeightKg} kg
        </p>
        {change !== 0 && <p>{Math.abs(change)} kg {change < 0 ? "down" : "up"} since you started.</p>}
        <p className="text-mist">{paceText(targets)}</p>
      </Panel>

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
