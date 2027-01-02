"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icons";
import { openTab } from "./tabs";

const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/quests", label: "Quests", icon: "quest" },
  { href: "/log", label: "Log", icon: "log" },
  { href: "/coach", label: "Coach", icon: "coach" },
  { href: "/progress", label: "Progress", icon: "progress" },
  { href: "/hero", label: "Hero", icon: "name" },
];

export function TabBar() {
  const path = usePathname();
  const now = TABS.findIndex((t) => t.href === path);
  return (
    <nav aria-label="Main" className="tab-bar">
      <div className="relative mx-auto flex max-w-xl">
        {now >= 0 && <span aria-hidden className="tab-light" style={{ transform: `translateX(${now * 100}%)` }} />}
        {TABS.map((t, i) => (
          <Link
            key={t.href}
            href={t.href}
            prefetch={false}
            className="tab"
            aria-current={i === now ? "page" : undefined}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey) return;
              e.preventDefault();
              if (i !== now) return openTab(t.href);
              // Like other phone apps: tapping the open tab goes back to its top.
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            <Icon name={t.icon} className="size-7" />
            {t.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
