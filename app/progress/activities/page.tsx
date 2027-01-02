"use client";

import { ActivityHistory } from "@/components/activity-history";
import { SubScreen } from "@/components/screen";
import { useSession } from "@/components/session";

export default function ActivitiesPage() {
  const session = useSession();
  if (session.status !== "ready") return null;
  return (
    <SubScreen title="Exercise" back="/progress" backLabel="Back to progress">
      <ActivityHistory uid={session.user.uid} hero={session.hero} />
    </SubScreen>
  );
}
