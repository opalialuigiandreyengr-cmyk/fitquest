"use client";

import { GpsRecorder } from "@/components/gps-recorder";
import { SubScreen } from "@/components/screen";
import { useSession } from "@/components/session";

export default function RecordPage() {
  const session = useSession();
  if (session.status !== "ready") return null;
  return (
    <SubScreen title="Record with GPS" back="/log" backLabel="Back to log">
      <GpsRecorder uid={session.user.uid} hero={session.hero} />
    </SubScreen>
  );
}
