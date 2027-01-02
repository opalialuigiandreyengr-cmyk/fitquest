"use client";

import { SubScreen } from "@/components/screen";
import { useSession } from "@/components/session";
import { BodyMeasures } from "@/components/body-measures";

export default function BodyPage() {
  const session = useSession();
  if (session.status !== "ready") return null;
  return (
    <SubScreen title="Body measurements" back="/progress" backLabel="Back to progress">
      <BodyMeasures hero={session.hero} />
    </SubScreen>
  );
}
