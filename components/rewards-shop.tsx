"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";
import { formatDay, today } from "@/lib/date";
import type { Hero } from "@/lib/hero";
import { play, wakeSound } from "@/lib/sound";
import { AURA_IDS, AURAS, MAX_TREATS, SHIELD_PRICE, shieldsNow, treatSchema, TREAT_IDEAS, type ShopAction } from "@/lib/shop";
import { MAX_SHIELDS } from "@/lib/streak";
import { Dungeon } from "./art/dungeon";
import { Embers } from "./art/embers";
import { HunterPortrait } from "./art/hunter-portrait";
import { Living } from "./art/living";
import owl from "./art/pictures/owl.webp";
import { Icon } from "./icons";
import { ErrorText, Field, Panel, PanelTitle } from "./ui";

const number = new Intl.NumberFormat("en-PH");
type Act = (key: string, action: ShopAction, said: string) => Promise<boolean>;

/** A price button that asks twice, and says what is missing. */
function Buy({ price, gold, busy, label, onBuy }: { price: number; gold: number; busy: boolean; label: string; onBuy: () => void }) {
  const [sure, setSure] = useState(false);
  useEffect(() => {
    if (!sure) return;
    const timer = setTimeout(() => setSure(false), 5000);
    return () => clearTimeout(timer);
  }, [sure]);
  const short = price - gold;
  if (short > 0) return <p className="py-2 text-base text-mist">{number.format(price)} gold<span className="block">{number.format(short)} more to go</span></p>;
  return (
    <button type="button" className={`btn w-full ${sure ? "btn-primary" : ""}`} disabled={busy} aria-label={sure ? `Confirm: ${label} for ${price} gold` : `${label} for ${price} gold`}
      onClick={() => { wakeSound(); if (sure) onBuy(); setSure(!sure); }}>
      {busy ? "Saving…" : sure ? "Tap to confirm" : <><Icon name="gold" className="size-5 text-gold" />{number.format(price)}</>}
    </button>
  );
}

export function RewardsShop({ hero }: { hero: Hero }) {
  const day = today();
  const { gold } = hero.progress;
  const shop = hero.shop ?? {};
  const [busy, setBusy] = useState("");
  const [error, setError] = useState<{ at: string; text: string }>();
  const [said, setSaid] = useState("");
  const [sales, setSales] = useState(0);
  // The same purchase keeps its id until it works, so a retry never pays twice.
  const tries = useRef<Record<string, string>>({});
  const idFor = (key: string) => (tries.current[key] ??= crypto.randomUUID());

  const act: Act = async (key, action, words) => {
    setBusy(key);
    setError(undefined);
    try {
      await api("/api/shop", { method: "POST", body: action });
      delete tries.current[key];
      setSaid(words);
      if (["shield", "aura", "treat"].includes(action.do)) {
        setSales((n) => n + 1);
        play("win");
      }
      return true;
    } catch (e) {
      setError({ at: key, text: (e as Error).message });
      return false;
    } finally {
      setBusy("");
    }
  };
  const problem = (key: string) => <ErrorText>{error?.at === key ? error.text : undefined}</ErrorText>;

  const shields = shieldsNow(hero, day);
  const hello = gold < 0 ? "You undid a quest after spending its gold. Earn it back first!" : gold < 50 ? "Welcome! Clear quests, then come back with gold." : "Welcome, hunter! Spend it well. You earned it.";

  return (
    <>
      <div className="shop-front -mt-4">
        <Dungeon id="wisp" className="absolute inset-0" />
        <Embers count={18} burst={sales} from={[0.7, 0.45]} color="#ffc95c" className="absolute inset-0 size-full" />
        <div className="shop-owl"><Living src={owl.src} motion="owl" /></div>
        <p role="status" className="shop-says">{said || hello}</p>
        <p className="shop-purse"><Icon name="gold" className="size-7" /><span className="tabular-nums">{number.format(gold)}</span><span className="sr-only">gold</span></p>
      </div>

      <Treats hero={hero} busy={busy} act={act} idFor={idFor} problem={problem} />

      <Panel className="space-y-3">
        <PanelTitle icon="shield">Streak shield</PanelTitle>
        <div className="flex items-center gap-4">
          <Icon name="shield" className="size-16 shrink-0 text-gold" />
          <p>Covers one missed day by itself, so your streak survives. You carry <strong className="font-semibold">{shields} of {MAX_SHIELDS}</strong>.</p>
        </div>
        {shields >= MAX_SHIELDS ? <p className="text-mist">You are full. Come back after one is used.</p>
          : <Buy label="Buy a streak shield" price={SHIELD_PRICE} gold={gold} busy={busy === "shield"} onBuy={() => act("shield", { do: "shield", id: idFor("shield") }, "A fine shield. May you never need it.")} />}
        {problem("shield")}
      </Panel>

      <Panel className="space-y-3">
        <PanelTitle icon="name">Auras</PanelTitle>
        <p className="text-mist">New colours for your portrait and your blade. Yours forever once bought.</p>
        <ul className="grid grid-cols-2 gap-2">
          {[null, ...AURA_IDS].map((id) => {
            const key = `aura-${id}`, worn = (shop.wearing ?? null) === id, owned = !id || shop.auras?.includes(id);
            const label = id ? AURAS[id].label : "Original";
            return (
              <li key={key} className="ware" data-worn={worn || undefined}>
                <HunterPortrait path={hero.profile.path} progress={1} aura={id} className="mx-auto w-28" />
                <h3 className="font-display text-lg leading-tight font-semibold">{label}</h3>
                <div className="mt-auto">
                  {worn ? <p className="flex min-h-11 items-center justify-center gap-2 font-medium text-gold"><Icon name="check" className="size-5" />Wearing</p>
                    : owned ? <button type="button" className="btn w-full" disabled={busy === key} aria-label={`Wear ${label}`} onClick={() => act(key, { do: "wear", aura: id }, "That suits you.")}>{busy === key ? "Saving…" : "Wear"}</button>
                    : <Buy label={`Buy the ${label} aura`} price={AURAS[id!].price} gold={gold} busy={busy === key} onBuy={() => act(key, { do: "aura", id: idFor(key), aura: id! }, "Ooh. That suits you.")} />}
                  {problem(key)}
                </div>
              </li>
            );
          })}
        </ul>
      </Panel>

      {!!shop.receipts?.length && (
        <Panel className="space-y-3">
          <PanelTitle icon="record">Bought</PanelTitle>
          <ul className="divide-y divide-line">
            {shop.receipts.slice(0, 10).map((r) => (
              <li key={r.id} className="flex items-center gap-3 py-2">
                <span className="min-w-0 flex-1"><span className="block font-medium break-words">{r.name}</span><span className="block text-base text-mist">{r.day === day ? "Today" : formatDay(r.day)}, {number.format(r.price)} gold</span>{problem(`undo-${r.id}`)}</span>
                {r.treat && r.day === day && (
                  <button type="button" className="text-link" disabled={busy === `undo-${r.id}`} aria-label={`Undo ${r.name}`} onClick={() => act(`undo-${r.id}`, { do: "undo", id: r.id }, "No problem. Your gold is back.")}>Undo</button>
                )}
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </>
  );
}

/** Real-life rewards, named and priced by the hero. */
function Treats({ hero, busy, act, idFor, problem }: { hero: Hero; busy: string; act: Act; idFor: (key: string) => string; problem: (key: string) => React.ReactNode }) {
  const treats = hero.shop?.treats ?? [];
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({ name: "", price: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [removing, setRemoving] = useState("");
  const ideas = TREAT_IDEAS.filter((i) => !treats.some((t) => t.name === i.name));

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const result = treatSchema.safeParse({ ...draft, price: draft.price.trim() ? draft.price.replace(/[, ]/g, "") : undefined });
    if (!result.success) {
      const found: Record<string, string> = {};
      for (const issue of result.error.issues) found[String(issue.path[0])] ??= issue.message;
      return setErrors(found);
    }
    if (await act("add", { do: "add", id: idFor("add"), treat: result.data }, "A good thing to work for.")) {
      setAdding(false);
      setDraft({ name: "", price: "" });
    }
  }

  return (
    <Panel lit className="space-y-3">
      <PanelTitle icon="shop">My real-life rewards</PanelTitle>
      {!treats.length && !adding && <p>Promise yourself something nice, set a price, then buy it with the gold you earn. A full day of quests is about 50 gold.</p>}
      <ul className="space-y-2">
        {treats.map((t) => (
          <li key={t.id} className="treat">
            <div className="flex items-center gap-3">
              <p className="min-w-0 flex-1 text-lg leading-tight font-medium break-words">{t.name}</p>
              <div className="w-36 shrink-0 text-center"><Buy label={`Buy ${t.name}`} price={t.price} gold={hero.progress.gold} busy={busy === t.id} onBuy={() => act(t.id, { do: "treat", id: idFor(t.id), treat: t.id }, `Enjoy it: ${t.name}!`)} /></div>
            </div>
            <button type="button" className="text-link text-mist!" disabled={busy === `remove-${t.id}`} aria-label={removing === t.id ? `Confirm: remove ${t.name}` : `Remove ${t.name}`}
              onClick={() => { if (removing === t.id) act(`remove-${t.id}`, { do: "remove", id: t.id }, "Taken off the shelf."); setRemoving(removing === t.id ? "" : t.id); }}>
              {removing === t.id ? "Tap again to remove" : "Remove"}
            </button>
            {problem(t.id)}{problem(`remove-${t.id}`)}
          </li>
        ))}
      </ul>
      {adding ? (
        <form onSubmit={add} noValidate className="space-y-4 border-t-2 border-line pt-4">
          {ideas.length > 0 && (
            <div>
              <p className="mb-2 text-mist">Ideas</p>
              <div className="flex flex-wrap gap-2">
                {ideas.map((i) => <button key={i.name} type="button" className="btn min-h-11! px-3! text-base" onClick={() => { setDraft({ name: i.name, price: String(i.price) }); setErrors({}); }}>{i.name}</button>)}
              </div>
            </div>
          )}
          <Field label="Reward" maxLength={40} autoComplete="off" value={draft.name} error={errors.name} onChange={(e) => { setDraft({ ...draft, name: e.target.value }); setErrors({}); }} />
          <Field label="Price" unit="gold" inputMode="numeric" autoComplete="off" hint="A full day of quests is about 50 gold, and a boss is 50 more." value={draft.price} error={errors.price} onChange={(e) => { setDraft({ ...draft, price: e.target.value }); setErrors({}); }} />
          {problem("add")}
          <div className="flex gap-3">
            <button type="button" className="btn" onClick={() => setAdding(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary flex-1" disabled={busy === "add"}>{busy === "add" ? "Saving…" : "Save reward"}</button>
          </div>
        </form>
      ) : treats.length < MAX_TREATS
        ? <button type="button" className={`btn w-full ${treats.length ? "" : "btn-primary"}`} onClick={() => setAdding(true)}><Icon name="plus" className="size-5" />Add a reward</button>
        : <p className="text-mist">Your shelf is full. Remove one to add another.</p>}
    </Panel>
  );
}
