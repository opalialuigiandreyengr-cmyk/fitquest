"use client";

import { ReminderSettings } from "@/components/reminder-settings";
import { SubScreen } from "@/components/screen";
import { useSession } from "@/components/session";

export default function RemindersPage() {
  const session = useSession();
  if (session.status !== "ready") return null;
  return (
    <SubScreen title="Reminders" back="/settings" backLabel="Back to settings">
      <ReminderSettings hero={session.hero} />
    </SubScreen>
  );
}
