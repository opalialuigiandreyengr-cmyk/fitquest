"use client";

import { SubScreen } from "@/components/screen";
import { useSession } from "@/components/session";
import { StoryRoad } from "@/components/story-road";

export default function StoryPage() {
  const session = useSession();
  if (session.status !== "ready") return null;
  return (
    <SubScreen title="Main story" back="/quests" backLabel="Back to quests">
      <StoryRoad hero={session.hero} />
    </SubScreen>
  );
}
