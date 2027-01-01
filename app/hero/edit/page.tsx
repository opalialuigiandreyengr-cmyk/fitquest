"use client";

import { useRouter } from "next/navigation";
import { HeroForm } from "@/components/hero-form";
import { SubScreen } from "@/components/screen";
import { useSession } from "@/components/session";

export default function EditHero() {
  const session = useSession();
  const router = useRouter();
  if (session.status !== "ready") return null;
  return (
    <SubScreen title="Edit profile" back="/hero" backLabel="Cancel and go back">
      <HeroForm initial={session.hero.profile} onSaved={() => router.push("/hero", { transitionTypes: ["pop"] })} />
    </SubScreen>
  );
}
