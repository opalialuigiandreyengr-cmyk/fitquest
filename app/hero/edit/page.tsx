"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icons";
import { HeroForm } from "@/components/hero-form";
import { useHomeRedirect, useSession } from "@/components/session";
import { Loading } from "@/components/ui";

export default function EditHero() {
  const session = useSession();
  const router = useRouter();
  useHomeRedirect("ready");
  if (session.status !== "ready") return <Loading />;
  return (
    <>
      <Link href="/hero" className="mb-4 inline-flex min-h-11 items-center gap-2 text-glow underline underline-offset-4">
        <Icon name="back" className="size-5" />
        Cancel and go back
      </Link>
      <HeroForm initial={session.hero.profile} onSaved={() => router.push("/hero")} />
    </>
  );
}
