import { StatusStrip } from "@/components/status-strip";
import { WaterTracker } from "@/components/water-tracker";

export default function LogPage() {
  return (
    <>
      <h1 className="sr-only">Log</h1>
      <StatusStrip />
      <WaterTracker />
    </>
  );
}
