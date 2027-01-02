"use client";

import { Embers } from "@/components/art/embers";
import { GameProvider } from "@/components/game";
import { useSession } from "@/components/session";
import { TabBar } from "@/components/tab-bar";
import { Tabs } from "@/components/tabs";

export default function GameLayout({ children }: { children: React.ReactNode }) {
  const session = useSession();
  if (session.status !== "ready") return null;
  return (
    <GameProvider uid={session.user.uid} hero={session.hero}>
      <Embers count={16} className="backdrop" />
      <Tabs />
      {children}
      <TabBar />
    </GameProvider>
  );
}
