"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { MEAL_TEXT, type Estimated } from "@/lib/estimate";
import { foodSchema, parseAmount, type Food } from "@/lib/foods";
import { shrinkPhoto } from "@/lib/photo";
import { mealOf, QTY, totalsOf } from "@/lib/meals";
import { AiCore } from "./art/ai-core";
import { useGame } from "./game";
import { Icon } from "./icons";
import { ErrorText, Field, Skeleton } from "./ui";

const number = new Intl.NumberFormat("en-PH");

/** An estimated food being checked. `mealId` stays the same so a retry can't log it twice. */
type Row = { mealId: string; id: string; listed: boolean; qty: number; name: string; portion: string; kcal: string; proteinG: string; open: boolean };

const rowOf = ({ food, qty, listed }: Estimated): Row => ({
  mealId: crypto.randomUUID(),
  id: food.id,
  listed,
  qty,
  name: food.name,
  portion: food.portion,
  kcal: String(food.kcal),
  proteinG: String(food.proteinG),
  open: false,
});
const check = (r: Row) =>
  foodSchema.safeParse({ id: r.id, name: r.name, portion: r.portion, kcal: parseAmount(r.kcal), proteinG: parseAmount(r.proteinG) });

/** Photograph or type a meal, let AI estimate it, check it, then log it. Nothing is saved before the last step. */
export function AiMeal({ startText, startNow, onDone }: { startText: string; startNow?: boolean; onDone: () => void }) {
  const { addMeal } = useGame();
  const [ready, setReady] = useState<boolean>();
  const [text, setText] = useState(startText);
  const [photo, setPhoto] = useState<string>();
  const [opening, setOpening] = useState(false);
  const [rows, setRows] = useState<Row[]>();
  const [keep, setKeep] = useState(false);
  const [busy, setBusy] = useState<"asking" | "saving">();
  const [error, setError] = useState("");

  useEffect(() => {
    let current = true;
    api<{ saved: boolean }>("/api/ai/key").then(
      (r) => {
        if (!current) return;
        setReady(r.saved);
        if (r.saved && startNow) estimate();
      },
      (e: Error) => current && setError(e.message),
    );
    return () => {
      current = false;
    };
  }, []);

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    // Lets the same picture be chosen again later.
    e.target.value = "";
    if (!file) return;
    setError("");
    setOpening(true);
    try {
      setPhoto(await shrinkPhoto(file));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOpening(false);
    }
  }

  async function estimate() {
    if (busy || opening) return;
    if (!photo && text.trim().length < MEAL_TEXT.min) return setError("Add a photo or type what you ate first.");
    setBusy("asking");
    setError("");
    try {
      const { items } = await api<{ items: Estimated[] }>("/api/ai/meal", { method: "POST", body: { text: text.trim(), photo }, large: !!photo });
      if (items.length) setRows(items.map(rowOf));
      else setError(photo
        ? "The AI saw no food in that photo. Try a clearer one, or type what you ate."
        : "The AI found no food in that. Try naming the dishes and how much you ate.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(undefined);
    }
  }

  const change = (mealId: string, patch: Partial<Row>) => setRows((all) => all?.map((r) => (r.mealId === mealId ? { ...r, ...patch } : r)));

  async function save() {
    if (!rows || busy) return;
    const foods = rows.map((r) => ({ row: r, result: check(r) }));
    const bad = foods.find((f) => !f.result.success);
    if (bad) {
      change(bad.row.mealId, { open: true });
      return setError(`Check the numbers for ${bad.row.name || "the food without a name"}.`);
    }
    setBusy("saving");
    setError("");
    try {
      for (const { row, result } of foods) {
        const food = result.data as Food;
        if (keep && !row.listed) await api("/api/foods", { method: "POST", body: { save: food } });
        await addMeal(row.mealId, food, row.qty);
      }
      onDone();
    } catch (e) {
      setError((e as Error).message);
      setBusy(undefined);
    }
  }

  if (ready === undefined) return error ? <ErrorText>{error}</ErrorText> : <Skeleton label="Loading" />;
  if (!ready) {
    return (
      <div className="space-y-4 text-center">
        <AiCore awake={false} className="mx-auto w-40" />
        <p>AI needs your OpenRouter key first. You can still log food by hand.</p>
        <Link href="/settings/ai" className="btn btn-primary w-full">Open Settings</Link>
      </div>
    );
  }

  if (busy === "asking") {
    return (
      <div role="status" className="space-y-3 pt-6 text-center">
        <AiCore awake className="mx-auto w-48" />
        <p className="font-display text-2xl font-semibold">Reading your meal…</p>
        <p className="text-mist">Free AI can take up to a minute. Keep the app open.</p>
      </div>
    );
  }

  if (!rows) {
    return (
      <form onSubmit={(e) => { e.preventDefault(); estimate(); }} noValidate className="space-y-4">
        {photo ? (
          <div className="relative">
            <img src={photo} alt="Your meal" className="max-h-72 w-full border border-glow object-cover" />
            <button type="button" className="sheet-nav absolute! top-2 right-2 bg-deep" aria-label="Remove photo" onClick={() => setPhoto(undefined)}><Icon name="close" /></button>
          </div>
        ) : (
          <label className="photo-pick">
            <input type="file" accept="image/*" className="sr-only" disabled={opening} onChange={pick} />
            <Icon name="camera" className="size-12 text-glow" />
            <span className="font-display text-lg font-semibold">{opening ? "Opening photo…" : "Take or choose a photo"}</span>
            <span className="text-base text-mist">From above, with the whole plate showing</span>
          </label>
        )}
        <label className="block">
          <span className="mb-1.5 block font-medium">{photo ? "Anything the photo can't show? (optional)" : "Or type what you ate"}</span>
          <textarea
            className="field min-h-24!"
            maxLength={MEAL_TEXT.max}
            placeholder={photo ? "Like: 2 cups rice, ate only half, cooked with gata" : "Like: 2 cups rice, 1 fried tilapia and half a cup of monggo"}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setError("");
            }}
          />
        </label>
        <p className="text-base text-mist">English or Filipino is fine. Amounts make it more accurate{photo ? ", because a photo can't show oil or how deep a bowl is" : ""}.</p>
        <ErrorText>{error}</ErrorText>
        <button className="btn btn-primary w-full"><Icon name="ai" className="size-5" />Estimate with AI</button>
        <p className="text-base text-mist">Your photo and text go to OpenRouter and a free AI model, which may keep them. FitQuest doesn't keep the photo, and removes its location first. Your name, email and health data aren't sent. Keep faces and anything private out of the picture.</p>
      </form>
    );
  }

  const good = rows.flatMap((r) => {
    const result = check(r);
    return result.success ? [mealOf(r.mealId, result.data, r.qty)] : [];
  });
  const total = totalsOf(good);
  return (
    <div className="space-y-4">
      {photo && <img src={photo} alt="Your meal" className="max-h-44 w-full border border-line object-cover" />}
      <p>Check this before you add it. AI can be wrong, so fix anything that looks off.</p>
      <ul className="space-y-2">
        {rows.map((r) => {
          const result = check(r);
          const meal = result.success ? mealOf(r.mealId, result.data, r.qty) : null;
          const problem = (key: keyof Food) => (result.success ? undefined : result.error.issues.find((i) => i.path[0] === key)?.message);
          return (
            <li key={r.mealId} className="readout space-y-3">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="font-medium break-words">{r.name}</p>
                  <p className="text-base leading-snug text-mist">1 portion is {r.portion}</p>
                  <p className={`mt-1 flex items-center gap-1.5 text-base ${r.listed ? "text-glow" : "text-gold"}`}>
                    <Icon name={r.listed ? "check" : "ai"} className="size-4" />{r.listed ? "From your food list" : "AI estimate"}
                  </p>
                </div>
                <button
                  type="button"
                  className="-mt-2 -mr-2 grid size-11 shrink-0 cursor-pointer place-items-center text-mist hover:text-ice"
                  aria-label={`Leave out ${r.name}`}
                  disabled={!!busy}
                  onClick={() => {
                    const rest = rows.filter((x) => x !== r);
                    setRows(rest.length ? rest : undefined);
                    setError("");
                  }}
                >
                  <Icon name="close" className="size-5" />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" className="btn w-12 px-0!" aria-label={`Less ${r.name}`} disabled={!!busy || r.qty <= QTY.min} onClick={() => change(r.mealId, { qty: r.qty - QTY.step })}><Icon name="minus" className="size-5" /></button>
                <output className="w-10 text-center font-display text-2xl font-semibold tabular-nums" aria-label={`Portions of ${r.name}`}>{r.qty}</output>
                <button type="button" className="btn w-12 px-0!" aria-label={`More ${r.name}`} disabled={!!busy || r.qty >= QTY.max} onClick={() => change(r.mealId, { qty: r.qty + QTY.step })}><Icon name="add" className="size-5" /></button>
                <p className="min-w-0 flex-1 text-right leading-snug tabular-nums">
                  <span className="block font-medium">{meal ? number.format(meal.kcal) : "–"} kcal</span>
                  <span className="block text-base text-mist">{meal ? number.format(meal.proteinG) : "–"} g protein</span>
                </p>
              </div>
              {r.open || !result.success ? (
                <div className="space-y-3">
                  {!r.listed && <Field label="Food name" maxLength={50} autoComplete="off" value={r.name} error={problem("name")} onChange={(e) => change(r.mealId, { name: e.target.value, open: true })} />}
                  <div className="grid grid-cols-2 items-start gap-3">
                    <Field label="Calories" unit="kcal" inputMode="decimal" autoComplete="off" value={r.kcal} error={problem("kcal")} onChange={(e) => change(r.mealId, { kcal: e.target.value, open: true })} />
                    <Field label="Protein" unit="g" inputMode="decimal" autoComplete="off" value={r.proteinG} error={problem("proteinG")} onChange={(e) => change(r.mealId, { proteinG: e.target.value, open: true })} />
                  </div>
                  <p className="text-base text-mist">For 1 portion, this meal only.</p>
                </div>
              ) : (
                <button type="button" className="text-link" disabled={!!busy} onClick={() => change(r.mealId, { open: true })}><Icon name="edit" className="size-5" />Fix the numbers</button>
              )}
            </li>
          );
        })}
      </ul>

      <p className="flex justify-between gap-4 border-y border-line py-3 font-display text-lg font-semibold tabular-nums">
        <span>Total</span><span>{number.format(total.kcal)} kcal, {number.format(total.proteinG)} g protein</span>
      </p>
      {rows.some((r) => !r.listed) && (
        <label className="choice">
          <input type="checkbox" className="size-5 accent-glow" checked={keep} disabled={!!busy} onChange={(e) => setKeep(e.target.checked)} />
          <span>Keep the AI foods in My foods for next time</span>
        </label>
      )}
      <ErrorText>{error}</ErrorText>
      <button type="button" className="btn btn-primary w-full" disabled={!!busy} onClick={save}>
        {busy === "saving" ? "Saving…" : `Add ${rows.length} ${rows.length === 1 ? "food" : "foods"} to today`}
      </button>
      <button type="button" className="text-link" disabled={!!busy} onClick={() => { setRows(undefined); setError(""); }}><Icon name="undo" className="size-5" />Go back and change it</button>
    </div>
  );
}
