"use client";

import { useState } from "react";
import type { Hero } from "@/lib/hero";
import type { QuestDay } from "@/lib/quests";
import { DRINK_LIMITS, totalMl, waterGoal, type Drink } from "@/lib/water";
import { Potion } from "./art/potion";
import { Icon, type IconName } from "./icons";
import { ErrorText, Panel, PanelTitle } from "./ui";

const SIZES: { icon: IconName; label: string; ml: number }[] = [
  { icon: "glass", label: "Glass", ml: 250 },
  { icon: "bottle", label: "Bottle", ml: 500 },
];
const number = new Intl.NumberFormat("en-PH");

export function WaterTracker({
  saved, hero, pours, onPour, onRemove,
}: {
  saved: QuestDay | null;
  hero: Hero;
  pours: Drink[];
  onPour: (ml: number) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
}) {
  const [custom, setCustom] = useState<string>();
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState("");

  const goal = waterGoal(saved, hero);
  const total = totalMl(saved?.drinks) + totalMl(pours);
  const left = goal - total;
  const last = saved?.drinks?.at(-1);

  async function attempt(action: () => Promise<void>) {
    setError("");
    try {
      await action();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function addCustom(e: React.FormEvent) {
    e.preventDefault();
    const ml = Math.round(Number(custom));
    if (!(ml >= DRINK_LIMITS.min && ml <= DRINK_LIMITS.max)) {
      return setError(`Enter an amount from ${DRINK_LIMITS.min} to ${number.format(DRINK_LIMITS.max)} ml.`);
    }
    setCustom(undefined);
    attempt(() => onPour(ml));
  }

  return (
    <Panel className="space-y-4">
      <PanelTitle icon="water">Water</PanelTitle>

      <div className="flex items-center gap-5">
        <Potion fill={Math.min(1, total / goal)} className="w-32 shrink-0" />
        <div role="status">
          <p className="font-display text-4xl leading-none font-bold tabular-nums">
            {number.format(total)} <span className="text-lg text-mist">ml</span>
          </p>
          <p className="mt-1 text-mist">of {number.format(goal)} ml</p>
          <p className={`mt-3 ${left > 0 ? "" : "text-gold"}`}>
            {left > 0 ? `${number.format(left)} ml to go.` : "Potion full! Water quest cleared."}
          </p>
          {left <= -1000 && <p className="mt-1 text-base text-mist">That's plenty. No need to force more.</p>}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {SIZES.map((s) => (
          <button key={s.ml} type="button" className="pour" onClick={() => attempt(() => onPour(s.ml))}>
            <Icon name={s.icon} className="size-7 text-glow" />
            <span className="font-medium">{s.label}</span>
            <span className="text-base text-mist">+{s.ml} ml</span>
          </button>
        ))}
        <button type="button" className="pour" aria-expanded={custom !== undefined} onClick={() => setCustom(custom === undefined ? "" : undefined)}>
          <Icon name="plus" className="size-7 text-glow" />
          <span className="font-medium">Other</span>
          <span className="text-base text-mist">Any size</span>
        </button>
      </div>

      {custom !== undefined && (
        <form onSubmit={addCustom} noValidate className="flex gap-2">
          <input
            autoFocus
            aria-label="Amount in ml"
            placeholder="Amount in ml"
            inputMode="numeric"
            className="field"
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
          />
          <button className="btn btn-primary">Add</button>
        </form>
      )}

      <ErrorText>{error}</ErrorText>

      {last && (
        <button
          type="button"
          className="inline-flex min-h-11 items-center gap-2 text-glow underline underline-offset-4 disabled:opacity-55"
          disabled={removing || pours.length > 0}
          onClick={async () => {
            setRemoving(true);
            await attempt(() => onRemove(last.id));
            setRemoving(false);
          }}
        >
          <Icon name="undo" className="size-5" />Undo last {number.format(last.ml)} ml
        </button>
      )}
    </Panel>
  );
}
