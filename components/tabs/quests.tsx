import { BossCard } from "@/components/boss-card";
import { GateCard } from "@/components/gate-card";
import { QuestBoard } from "@/components/quest-board";
import { StoryCard } from "@/components/story-card";
import { StatusStrip } from "@/components/status-strip";
import { MinimumQuest, StreakPanel } from "@/components/streak-panel";

export default function QuestsPage() {
  return (
    <>
      <h1 className="sr-only">Quests</h1>
      <StatusStrip />
      <GateCard />
      <BossCard />
      <StoryCard />
      <QuestBoard />
      <StreakPanel />
      <MinimumQuest />
    </>
  );
}
