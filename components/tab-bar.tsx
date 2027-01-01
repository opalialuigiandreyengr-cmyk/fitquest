"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icons";

const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/quests", label: "Quests", icon: "quest" },
  { href: "/log", label: "Log", icon: "log" },
  { href: "/progress", label: "Progress", icon: "progress" },
  { href: "/hero", label: "Hero", icon: "name" },
];

export function TabBar() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="tab-bar">
      <div className="mx-auto flex max-w-xl">
        {TABS.map((t) => (
          <Link key={t.href} href={t.href} className="tab" aria-current={path === t.href ? "page" : undefined}>
            <Icon name={t.icon} className="size-7" />
            {t.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
