import { MealLog } from "@/components/meal-log";
import { StatusStrip } from "@/components/status-strip";
import { TabScreen } from "@/components/tab-screen";
import { WaterTracker } from "@/components/water-tracker";
import { WeightLog } from "@/components/weight-log";

export default function LogPage() {
  return (
    <TabScreen>
      <h1 className="sr-only">Log</h1>
      <StatusStrip />
      <WaterTracker />
      <MealLog />
      <WeightLog />
    </TabScreen>
  );
}
