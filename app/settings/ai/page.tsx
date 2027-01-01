"use client";

import { AiKey, AiNotes } from "@/components/ai-key";
import { SubScreen } from "@/components/screen";
import { useSession } from "@/components/session";

export default function AiSettings() {
  if (useSession().status !== "ready") return null;
  return (
    <SubScreen title="AI assistant" back="/settings" backLabel="Back to settings">
      <AiKey />
      <AiNotes />
    </SubScreen>
  );
}
