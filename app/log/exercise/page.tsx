"use client";

import { ExerciseForm } from "@/components/exercise-form";
import { SubScreen } from "@/components/screen";
import { useSession } from "@/components/session";

export default function ExercisePage() {
  const session = useSession();
  if (session.status !== "ready") return null;
  return (
    <SubScreen title="Add exercise" back="/log" backLabel="Back to log">
      <ExerciseForm uid={session.user.uid} hero={session.hero} />
    </SubScreen>
  );
}
