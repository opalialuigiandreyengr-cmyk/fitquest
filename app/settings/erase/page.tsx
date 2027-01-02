"use client";

import { Erase } from "@/components/erase";
import { SubScreen } from "@/components/screen";
import { useSession } from "@/components/session";

export default function ErasePage() {
  const session = useSession();
  if (session.status !== "ready") return null;
  return (
    <SubScreen title="Clear or delete" back="/settings" backLabel="Back to settings">
      <Erase uid={session.user.uid} />
    </SubScreen>
  );
}
