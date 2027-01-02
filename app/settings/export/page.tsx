"use client";

import { DataExport } from "@/components/data-export";
import { LoadCopy } from "@/components/load-copy";
import { SubScreen } from "@/components/screen";
import { useSession } from "@/components/session";

export default function ExportPage() {
  const session = useSession();
  if (session.status !== "ready") return null;
  return (
    <SubScreen title="My data" back="/settings" backLabel="Back to settings">
      <DataExport uid={session.user.uid} />
      <LoadCopy uid={session.user.uid} />
    </SubScreen>
  );
}
