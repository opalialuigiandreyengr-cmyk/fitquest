import { QuestBoard } from "@/components/quest-board";
import { StatusStrip } from "@/components/status-strip";
import { MinimumQuest, StreakPanel } from "@/components/streak-panel";

export default function QuestsPage() {
  return (
    <>
      <h1 className="sr-only">Quests</h1>
      <StatusStrip />
      <StreakPanel />
      <QuestBoard />
      <MinimumQuest />
    </>
  );
}
