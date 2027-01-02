"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { useGame } from "../game";
import { PullRefresh } from "../pull-refresh";
import { Screen } from "../screen";
import CoachTab from "./coach";
import HeroTab from "./hero";
import LogTab from "./log";
import ProgressTab from "./progress";
import QuestsTab from "./quests";

const TABS = { "/quests": QuestsTab, "/log": LogTab, "/coach": CoachTab, "/progress": ProgressTab, "/hero": HeroTab };
const ORDER = Object.keys(TABS);

/** Switches tab without asking the server for a page, because all of them are already loaded. */
export function openTab(href: string) {
  window.history.pushState(null, "", href);
  window.scrollTo(0, 0);
}

/** The open tab. It slides in from the side it sits on, and pulls down to refresh. */
export function Tabs() {
  const { refresh } = useGame();
  const path = usePathname();
  // Coming back from a longer screen starts at the top, not halfway down.
  useLayoutEffect(() => { window.scrollTo(0, 0); }, []);
  const [shown, setShown] = useState({ path, from: "" });
  if (shown.path !== path) {
    setShown({ path, from: ORDER.indexOf(path) > ORDER.indexOf(shown.path) ? "tab-next" : "tab-prev" });
  }
  const Tab = TABS[path as keyof typeof TABS];
  if (!Tab) return null;
  return (
    <Screen className="pb-20">
      <PullRefresh onRefresh={refresh}>
        <div key={path} className={`space-y-4 ${shown.from}`}><Tab /></div>
      </PullRefresh>
    </Screen>
  );
}
