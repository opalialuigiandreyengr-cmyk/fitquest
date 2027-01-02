"use client";

import { Badges } from "@/components/badges";
import { SubScreen } from "@/components/screen";
import { useSession } from "@/components/session";

export default function BadgesPage() {
  const session = useSession();
  if (session.status !== "ready") return null;
  return (
    <SubScreen title="Badges and titles" back="/hero" backLabel="Back to hero">
      <Badges hero={session.hero} />
    </SubScreen>
  );
}
