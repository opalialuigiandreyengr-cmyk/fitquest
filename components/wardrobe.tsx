"use client";

import { useState } from "react";
import type { Hero } from "@/lib/hero";
import { GEAR, gearName, OWNED, WORN, type GearKind, type ShopAction } from "@/lib/shop";
import { BLADE_PICTURES, Dungeon, HunterBack } from "./art/dungeon";
import { Embers } from "./art/embers";
import { HunterPortrait } from "./art/hunter-portrait";
import { Buy } from "./buy";
import { Icon } from "./icons";
import { Panel, PanelTitle } from "./ui";

const KINDS: { id: GearKind; label: string; first: string; about: string }[] = [
  { id: "blade", label: "Blades", first: "Blade of light", about: "The one you woke up with." },
  { id: "outfit", label: "Outfits", first: "Hunter's coat", about: "Simple, strong and yours from day one." },
  { id: "aura", label: "Auras", first: "Original", about: "The colours of your own path." },
];
type Look = Record<GearKind, string | null>;
const ids = (kind: GearKind) => [null, ...Object.keys(GEAR[kind])];

/** Gear that changes how the hunter is drawn. Everything can be tried on before it is bought. */
export function Wardrobe({ hero, busy, act, idFor, problem }: { hero: Hero; busy: string; act: (key: string, action: ShopAction, said: string) => Promise<boolean>; idFor: (key: string) => string; problem: (key: string) => React.ReactNode }) {
  const shop = hero.shop ?? {};
  const worn: Look = { blade: shop.blade ?? null, outfit: shop.outfit ?? null, aura: shop.wearing ?? null };
  const [kind, setKind] = useState<GearKind>("blade");
  const [tried, setTried] = useState<Partial<Look>>({});
  const [sales, setSales] = useState(0);

  const look = { ...worn, ...tried };
  const owns = (k: GearKind, id: string | null) => !id || !!(shop[OWNED[k]] as string[] | undefined)?.includes(id);
  const { first, about } = KINDS.find((k) => k.id === kind)!;
  const nameOf = (id: string | null) => (id ? GEAR[kind][id].label : first);
  const at = look[kind], key = `gear-${kind}-${at}`, item = at ? GEAR[kind][at] : null;
  const changed = KINDS.some((k) => look[k.id] !== worn[k.id]);

  async function send(action: ShopAction, said: string) {
    if (!(await act(key, action, said))) return;
    if (action.do === "gear") setSales((n) => n + 1);
  }

  return (
    <Panel lit className="space-y-4">
      <PanelTitle icon="vanguard">Wardrobe</PanelTitle>
      <div className="wear-stage">
        <Dungeon id="knight" className="absolute inset-0" />
        <HunterBack look={look} className="wear-hunter" />
        <HunterPortrait path={hero.profile.path} progress={1} look={look} className="wear-face" />
        <Embers count={10} burst={sales} from={[0.5, 0.5]} color="#ffc95c" className="absolute inset-0 size-full" />
        {changed && <button type="button" className="wear-reset" onClick={() => setTried({})}><Icon name="undo" className="size-5" />Back to mine</button>}
      </div>

      <div role="group" aria-label="Kind of gear" className="grid grid-cols-3 gap-2">
        {KINDS.map((k) => <button key={k.id} type="button" className="range" aria-pressed={kind === k.id} onClick={() => setKind(k.id)}>{k.label}</button>)}
      </div>
      <ul key={kind} className="wear-row">
        {ids(kind).map((id) => {
          const on = worn[kind] === id;
          return (
            <li key={`${kind}-${id}`}>
              <button type="button" className="wear-item" aria-pressed={at === id} aria-label={`Try ${nameOf(id)}`} onClick={() => setTried({ ...tried, [kind]: id })}>
                {kind === "blade" ? <span aria-hidden className="wear-blade" data-blade={id ?? undefined}><img src={BLADE_PICTURES[id ?? "light"]} alt="" draggable={false} /></span>
                  : <HunterPortrait path={hero.profile.path} progress={1} look={{ outfit: kind === "outfit" ? id : look.outfit, aura: kind === "aura" ? id : look.aura }} className="w-full" />}
                <span className="leading-tight font-medium">{nameOf(id)}</span>
                <span className={`mt-auto flex items-center justify-center gap-1 text-base ${on ? "text-gold" : "text-mist"}`}>
                  {on ? <><Icon name="check" className="size-4" />Wearing</> : owns(kind, id) ? "Yours" : <><Icon name="gold" className="size-4 text-gold" />{GEAR[kind][id!].price.toLocaleString("en-PH")}</>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div>
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-display text-2xl leading-tight font-semibold">{nameOf(at)}</h3>
          {at !== worn[kind] && !owns(kind, at) && <p className="shrink-0 text-gold">Trying it on</p>}
        </div>
        <p className="min-h-[3em] text-mist">{item ? item.about : about}</p>
        <div className="mt-3 text-center">
          {at === worn[kind] ? <p className="flex min-h-12 items-center justify-center gap-2 font-medium text-gold"><Icon name="check" className="size-5" />Wearing</p>
            : owns(kind, at) ? <button type="button" className="btn btn-primary w-full" disabled={busy === key} aria-label={`Wear ${nameOf(at)}`} onClick={() => send({ do: "wear", kind, item: at }, "That suits you.")}>{busy === key ? "Saving…" : "Wear it"}</button>
            : <Buy key={key} word="Buy for" label={`Buy the ${gearName(kind, at!)}`} price={item!.price} gold={hero.progress.gold} busy={busy === key} onBuy={() => send({ do: "gear", id: idFor(key), kind, item: at! }, "Ooh. That suits you.")} />}
          {problem(key)}
        </div>
      </div>
    </Panel>
  );
}
