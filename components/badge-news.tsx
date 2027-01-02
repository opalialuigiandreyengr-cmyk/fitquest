"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { newBadges, type Badge } from "@/lib/badges";
import { api } from "@/lib/client";
import type { Hero } from "@/lib/hero";
import { Medal } from "./art/medal";
import { Icon } from "./icons";

/** Said once while the app is open. The Hero tab keeps counting them until they are looked at. */
const told = new Set<string>();
const SHOWN_MS = 6000;

/** A note under the top bar when a badge is earned. */
export function BadgeNews({ hero }: { hero: Hero }) {
  const [news, setNews] = useState<Badge[]>([]);
  const fresh = newBadges(hero).filter((b) => !told.has(b.id)), ids = fresh.map((b) => b.id).join();

  // Heroes from before badges get their days counted once.
  const counted = !!hero.tally;
  useEffect(() => { if (!counted) api("/api/badges", { method: "POST", body: {} }).catch(() => {}); }, [counted]);

  useEffect(() => {
    if (!ids || !counted) return;
    // A fight or a level up finishes first.
    const timer = setInterval(() => {
      if (document.querySelector("dialog[open]") || document.hidden) return;
      clearInterval(timer);
      fresh.forEach((b) => told.add(b.id));
      setNews(fresh);
    }, 700);
    return () => clearInterval(timer);
    // `ids` stands for `fresh`, which is a new list each time.
  }, [ids, counted]);

  useEffect(() => {
    if (!news.length) return;
    const timer = setTimeout(() => setNews([]), SHOWN_MS);
    return () => clearTimeout(timer);
  }, [news]);

  const best = news.reduce<Badge | undefined>((a, b) => (!a || b.tier > a.tier ? b : a), undefined);
  return (
    <div role="status">
      {best && (
        <Link href="/hero/badges" transitionTypes={["push"]} className="badge-news">
          <Medal family={best.family} tier={best.tier} className="w-14 shrink-0" />
          <span className="min-w-0 flex-1 leading-snug">
            <span className="block text-base text-gold">{news.length > 1 ? `${news.length} new badges` : "New badge"}</span>
            <span className="block font-display text-lg font-semibold">{news.length > 1 ? `${best.name} and ${news.length - 1} more` : best.name}</span>
          </span>
          <Icon name="chevron" className="size-5 text-mist" />
        </Link>
      )}
    </div>
  );
}
