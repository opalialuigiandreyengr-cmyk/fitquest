"use client";

import { HeroForm } from "@/components/hero-form";
import { useSession } from "@/components/session";

export default function Awaken() {
  if (useSession().status !== "needsHero") return null;
  // Once saved, the live hero document arrives and the session opens the quests.
  return <HeroForm onSaved={() => {}} />;
}
