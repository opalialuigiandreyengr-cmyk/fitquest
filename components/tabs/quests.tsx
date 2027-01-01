import { QuestBoard } from "@/components/quest-board";
import { StatusStrip } from "@/components/status-strip";

export default function QuestsPage() {
  return (
    <>
      <h1 className="sr-only">Quests</h1>
      <StatusStrip />
      <QuestBoard />
    </>
  );
}
