"use client";

import { GameProvider } from "@/components/game";
import { useHomeRedirect, useSession } from "@/components/session";
import { TabBar } from "@/components/tab-bar";
import { Loading } from "@/components/ui";

export default function GameLayout({ children }: { children: React.ReactNode }) {
  const session = useSession();
  useHomeRedirect("ready");
  if (session.status !== "ready") return <Loading />;
  return (
    <GameProvider uid={session.user.uid} hero={session.hero}>
      <div className="space-y-4 pb-20">{children}</div>
      <TabBar />
    </GameProvider>
  );
}
