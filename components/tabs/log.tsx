import { ExerciseLog } from "@/components/exercise-log";
import { FastingRow } from "@/components/fasting-timer";
import { useGame } from "@/components/game";
import { MealLog } from "@/components/meal-log";
import { MoodLog } from "@/components/mood-log";
import { SleepLog } from "@/components/sleep-log";
import { StatusStrip } from "@/components/status-strip";
import { WaterTracker } from "@/components/water-tracker";
import { WeightLog } from "@/components/weight-log";

export default function LogPage() {
  const { hero } = useGame();
  return (
    <>
      <h1 className="sr-only">Log</h1>
      <StatusStrip />
      <WaterTracker />
      <ExerciseLog />
      <MealLog />
      <FastingRow hero={hero} />
      <SleepLog />
      <MoodLog />
      <WeightLog />
    </>
  );
}
