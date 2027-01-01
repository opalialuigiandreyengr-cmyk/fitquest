"use client";

import { GameProvider } from "@/components/game";
import { useSession } from "@/components/session";
import { TabBar } from "@/components/tab-bar";
import { Tabs } from "@/components/tabs";

export default function GameLayout({ children }: { children: React.ReactNode }) {
  const session = useSession();
  if (session.status !== "ready") return null;
  return (
    <GameProvider uid={session.user.uid} hero={session.hero}>
      <Tabs />
      {children}
      <TabBar />
    </GameProvider>
  );
}
