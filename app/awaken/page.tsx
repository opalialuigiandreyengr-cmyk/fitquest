"use client";

import { HeroForm } from "@/components/hero-form";
import { LoadCopy } from "@/components/load-copy";
import { useSession } from "@/components/session";

export default function Awaken() {
  const session = useSession();
  if (session.status !== "needsHero") return null;
  // Once saved, the live hero document arrives and the session opens the quests.
  return (
    <>
      <HeroForm onSaved={() => {}} />
      <div className="mt-5"><LoadCopy uid={session.user.uid} isNew /></div>
    </>
  );
}
