"use client";

import { useEffect, useState } from "react";
import { ALL_BADGES, BADGES, badgesOf, countsOf, earnedBadges, FAMILIES, howTo, newBadges, nextBadges, titleOf, type Badge, type Family } from "@/lib/badges";
import { api } from "@/lib/client";
import type { Hero } from "@/lib/hero";
import { Medal } from "./art/medal";
import { Icon } from "./icons";
import { ErrorText, Panel } from "./ui";

const save = (body: object) => api("/api/badges", { method: "POST", body });
const TIERS = ["Bronze", "Silver", "Gold", "Mythic"];

/** The title on a ribbon, as worn under the hero's name. */
export const TitleRibbon = ({ children }: { children: string }) => <p className="title-ribbon"><span>{children}</span></p>;

const Meter = ({ badge, count }: { badge: Badge; count: number }) => (
  <span className="badge-meter" aria-hidden><i style={{ width: `${Math.min(100, (count / badge.at) * 100)}%` }} /></span>
);

export function Badges({ hero }: { hero: Hero }) {
  const [open, setOpen] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Marked as seen at once, but they keep their "New" while this screen is open.
  const [fresh, setFresh] = useState<string[]>([]);
  const counts = countsOf(hero), earned = new Set(earnedBadges(hero).map((b) => b.id)), title = titleOf(hero);
  const unseen = newBadges(hero).map((b) => b.id).join();

  useEffect(() => {
    if (!unseen) return;
    const ids = unseen.split(",");
    setFresh((f) => [...new Set([...f, ...ids])]);
    save({ seen: ids }).catch(() => {}); // Without internet they are simply still new next time.
  }, [unseen]);

  async function wear(id: string | null) {
    setBusy(true);
    setError("");
    try {
      await save({ title: id });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Panel lit className="space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div className="shrink-0">
            <p className="font-display text-4xl leading-none font-bold tabular-nums">{earned.size}<span className="text-2xl text-mist"> of {ALL_BADGES.length}</span></p>
            <p className="mt-1 text-mist">badges earned</p>
          </div>
          {title ? <div className="min-w-0 text-right"><TitleRibbon>{title}</TitleRibbon><button type="button" className="link-quiet mt-1" disabled={busy} onClick={() => wear(null)}>Take off</button></div>
            : <p className="max-w-40 text-right leading-snug">{earned.size ? "Tap a badge to wear its title." : "Each badge comes with a title to wear."}</p>}
        </div>
        <div>
          <h2 className="mb-3 font-display text-xl font-semibold">Almost there</h2>
          <ul className="space-y-4">
            {nextBadges(hero).slice(0, 3).map((b) => (
              <li key={b.id} className="flex items-center gap-3">
                <Medal family={b.family} tier={b.tier} locked className="w-14 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="flex justify-between gap-3 leading-snug"><span className="font-medium">{b.name}</span><span className="shrink-0 text-mist tabular-nums">{b.count} / {b.at}</span></p>
                  <Meter badge={b} count={b.count} />
                  <p className="mt-1 text-base leading-snug text-mist">{howTo(b)}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </Panel>

      {FAMILIES.map((family) => <Shelf key={family} {...{ family, earned, fresh, open, setOpen, title, busy, wear, error }} count={counts[family]} />)}
      <p className="text-base text-mist">Badges are for what you do, never for your weight or how little you eat. They give no XP or gold.</p>
    </>
  );
}

type ShelfProps = { family: Family; count: number; earned: Set<string>; fresh: string[]; open: string; setOpen: (id: string) => void; title?: string; busy: boolean; error: string; wear: (id: string | null) => void };

/** One family's four badges. Tapping one shows what it takes, or puts on its title. */
function Shelf({ family, count, earned, fresh, open, setOpen, title, busy, error, wear }: ShelfProps) {
  const all = badgesOf(family), shown = all.find((b) => b.id === open), next = all.find((b) => !earned.has(b.id));
  const { label, one, many } = BADGES[family];
  return (
    <Panel className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="shrink-0 font-display text-xl font-semibold">{label}</h2>
        <p className="text-right text-base text-mist">{family === "level" ? `Level ${count}` : `${family === "streak" ? "Best: " : ""}${count.toLocaleString("en-PH")} ${count === 1 ? one : many}`}</p>
      </div>
      <ul className="grid grid-cols-4 gap-2">
        {all.map((b) => {
          const has = earned.has(b.id);
          return (
            <li key={b.id}>
              <button type="button" className="badge-slot" aria-pressed={open === b.id} aria-label={`${b.name}, ${has ? "earned" : "locked"}`} onClick={() => setOpen(open === b.id ? "" : b.id)}>
                <Medal family={family} tier={b.tier} locked={!has} className="w-full" />
                {has && b.name === title && <span className="badge-tag">Worn</span>}
                {has && b.name !== title && fresh.includes(b.id) && <span className="badge-tag" data-new>New</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {shown ? (
        <div className="readout space-y-3" role="status">
          <div>
            <p className="font-display text-xl leading-tight font-semibold">{shown.name}</p>
            <p className="text-mist">{TIERS[shown.tier - 1]}. {howTo(shown)}.</p>
          </div>
          {!earned.has(shown.id) ? <p className="flex items-center gap-2"><Icon name="lock" className="size-5 text-mist" />{(shown.at - count).toLocaleString("en-PH")} more to go</p>
            : <button type="button" className="btn btn-primary w-full" disabled={busy} onClick={() => wear(shown.name === title ? null : shown.id)}>{shown.name === title ? "Take off this title" : "Wear this title"}</button>}
          <ErrorText>{error}</ErrorText>
        </div>
      ) : next ? (
        <div><Meter badge={next} count={count} /><p className="mt-1.5 text-base leading-snug text-mist">{(next.at - count).toLocaleString("en-PH")} more for {next.name}.</p></div>
      ) : <p className="text-gold">You have them all.</p>}
    </Panel>
  );
}
