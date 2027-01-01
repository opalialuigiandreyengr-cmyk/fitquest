"use client";

import { useGame } from "./game";
import { PullRefresh } from "./pull-refresh";
import { Screen } from "./screen";

/** One of the main tabs: slides sideways between tabs, and pulls down to refresh. */
export function TabScreen({ children }: { children: React.ReactNode }) {
  const { refresh } = useGame();
  return (
    <Screen className="pb-20">
      <PullRefresh onRefresh={refresh}>{children}</PullRefresh>
    </Screen>
  );
}
