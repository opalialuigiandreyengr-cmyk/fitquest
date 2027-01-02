"use client";

import { FastingTimer } from "@/components/fasting-timer";
import { SubScreen } from "@/components/screen";
import { useSession } from "@/components/session";

export default function FastingPage() {
  const session = useSession();
  if (session.status !== "ready") return null;
  return (
    <SubScreen title="Fasting timer" back="/log" backLabel="Back to log">
      <FastingTimer hero={session.hero} />
    </SubScreen>
  );
}
