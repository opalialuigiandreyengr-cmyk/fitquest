"use client";

import { SubScreen } from "@/components/screen";
import { useSession } from "@/components/session";
import { WeeklyReport } from "@/components/weekly-report";

export default function ReportPage() {
  const session = useSession();
  if (session.status !== "ready") return null;
  return (
    <SubScreen title="Weekly report" back="/progress" backLabel="Back to progress">
      <WeeklyReport uid={session.user.uid} hero={session.hero} />
    </SubScreen>
  );
}
