"use client";

import { useState } from "react";
import { api } from "@/lib/client";
import { parseKg, roundKg, SURPRISING_CHANGE_KG, WEIGHT_LIMITS } from "@/lib/weight";
import { useGame } from "./game";
import { Icon } from "./icons";
import { ErrorText, Panel, PanelTitle } from "./ui";
import { useWeights } from "./use-weights";

export function WeightLog() {
  const { uid, day, hero } = useGame();
  const { entries } = useWeights(uid);
  const [typed, setTyped] = useState<string>();
  const [unsure, setUnsure] = useState<number>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [news, setNews] = useState("");

  const current = hero.profile.weightKg;
  const text = typed ?? current.toFixed(1);
  const loggedToday = entries?.at(-1)?.day === day;
  const optional = hero.profile.healthFlags.includes("eatingDisorder");

  function change(value: string) {
    setTyped(value);
    setUnsure(undefined);
    setError("");
    setNews("");
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNews("");
    const kg = parseKg(text);
    if (kg === null) return setError(`Enter a weight from ${WEIGHT_LIMITS.min} to ${WEIGHT_LIMITS.max} kg.`);
    if (Math.abs(kg - current) > SURPRISING_CHANGE_KG && unsure !== kg) return setUnsure(kg);
    setSaving(true);
    try {
      await api("/api/weight", { method: "POST", body: { day, kg } });
      setTyped(undefined);
      setUnsure(undefined);
      setNews(`Saved ${kg} kg. Your trail in Progress is updated.`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const step = (by: number) => change(roundKg((parseKg(text) ?? current) + by).toFixed(1));

  return (
    <Panel className="space-y-4">
      <PanelTitle icon="scale">Weight</PanelTitle>
      <form onSubmit={save} noValidate className="space-y-4">
        <div className="flex items-stretch gap-2">
          <button type="button" className="btn w-14 px-0!" aria-label="Lower by 0.1 kg" onClick={() => step(-0.1)}><Icon name="minus" /></button>
          <label className="relative flex-1">
            <span className="sr-only">Weight in kg</span>
            <input
              className="field h-16 pr-11 text-center font-display text-4xl font-bold tabular-nums"
              inputMode="decimal"
              autoComplete="off"
              value={text}
              onFocus={(e) => e.target.select()}
              onChange={(e) => change(e.target.value)}
            />
            <span aria-hidden className="absolute inset-y-0 right-3 grid place-items-center text-lg text-mist">kg</span>
          </label>
          <button type="button" className="btn w-14 px-0!" aria-label="Raise by 0.1 kg" onClick={() => step(0.1)}><Icon name="add" /></button>
        </div>

        {unsure !== undefined && (
          <p role="alert" className="flex gap-3">
            <Icon name="warning" className="size-6 text-gold" />
            That's {roundKg(Math.abs(unsure - current))} kg {unsure < current ? "less" : "more"} than last time. If it's right, save again.
          </p>
        )}
        <ErrorText>{error}</ErrorText>
        <button className="btn btn-primary w-full" disabled={saving}>
          {saving ? "Saving…" : unsure !== undefined ? "Yes, save it" : loggedToday ? "Update today's weight" : "Save today's weight"}
        </button>
        <p role="status" className={news ? "text-gold" : "text-base text-mist"}>
          {news ||
            (optional
              ? "Weighing in is optional. Skip it whenever it doesn't feel good."
              : "Best in the morning, before breakfast. Once or twice a week is plenty.")}
        </p>
      </form>
    </Panel>
  );
}
