"use client";

import { HeroForm } from "@/components/hero-form";
import { useHomeRedirect, useSession } from "@/components/session";
import { Loading } from "@/components/ui";

export default function Awaken() {
  const session = useSession();
  useHomeRedirect("needsHero");
  if (session.status !== "needsHero") return <Loading />;
  // Once saved, the live hero document arrives and the redirect above opens the status window.
  return <HeroForm onSaved={() => {}} />;
}
