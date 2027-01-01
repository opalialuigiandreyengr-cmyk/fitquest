"use client";

import Link from "next/link";
import { AiKey, AiNotes } from "@/components/ai-key";
import { Icon } from "@/components/icons";
import { useHomeRedirect, useSession } from "@/components/session";
import { Loading } from "@/components/ui";

export default function Settings() {
  const session = useSession();
  useHomeRedirect("ready");
  if (session.status !== "ready") return <Loading />;
  return (
    <div className="space-y-4">
      <Link href="/hero" className="inline-flex min-h-11 items-center gap-2 text-glow underline underline-offset-4">
        <Icon name="back" className="size-5" />
        Back to hero
      </Link>
      <h1 className="font-display text-3xl font-bold">Settings</h1>
      <AiKey />
      <AiNotes />
    </div>
  );
}
