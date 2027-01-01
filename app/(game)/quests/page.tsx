import { QuestBoard } from "@/components/quest-board";
import { StatusStrip } from "@/components/status-strip";
import { TabScreen } from "@/components/tab-screen";

export default function QuestsPage() {
  return (
    <TabScreen>
      <h1 className="sr-only">Quests</h1>
      <StatusStrip />
      <QuestBoard />
    </TabScreen>
  );
}
