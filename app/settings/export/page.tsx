"use client";

import { DataExport } from "@/components/data-export";
import { SubScreen } from "@/components/screen";
import { useSession } from "@/components/session";

export default function ExportPage() {
  const session = useSession();
  if (session.status !== "ready") return null;
  return (
    <SubScreen title="Save my data" back="/settings" backLabel="Back to settings">
      <DataExport uid={session.user.uid} />
    </SubScreen>
  );
}
