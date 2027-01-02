"use client";

import { SubScreen } from "@/components/screen";
import { useSession } from "@/components/session";
import { CalendarHistory } from "@/components/calendar-history";

export default function CalendarPage() {
  const session = useSession();
  if (session.status !== "ready") return null;
  return (
    <SubScreen title="Calendar" back="/progress" backLabel="Back to progress">
      <CalendarHistory uid={session.user.uid} hero={session.hero} />
    </SubScreen>
  );
}
