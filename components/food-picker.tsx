"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/client";
import {
  addRecent, findFoods, FOOD_GROUPS, foodList, foodSchema, isStarter, parseAmount, usualFoods,
  type Food, type FoodGroup, type ListedFood, type UsualFood,
} from "@/lib/foods";
import { mealOf, QTY } from "@/lib/meals";
import { AiMeal } from "./ai-meal";
import { useGame } from "./game";
import { Icon, type IconName } from "./icons";
import { ErrorText, Field } from "./ui";

const number = new Intl.NumberFormat("en-PH");
const saveFood = (save: Food) => api("/api/foods", { method: "POST", body: { save } });

/**
 * Full-screen window for choosing a food, then its portions. With `describe`, it opens on AI's estimate
 * of that text instead.
 */
export function FoodPicker({ describe, onLogged, onClose }: { describe?: string; onLogged?: () => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { hero, saved } = useGame();
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState<FoodGroup>();
  // "new" is the form for a food that isn't on the list yet. "ai" is a photo or description for AI.
  const [chosen, setChosen] = useState<ListedFood | "new" | "ai" | undefined>(describe ? "ai" : undefined);
  const [startQty, setStartQty] = useState(1);
  const [goingBack, setGoingBack] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const foods = useMemo(() => foodList(hero.foods), [hero.foods]);
  const usual = useMemo(() => {
    // Today's log fills in foods eaten before recents were kept.
    const older = (saved?.meals ?? []).filter((m) => !hero.recentFoods?.some((r) => r.id === m.foodId));
    const recent = older.reduce((list, m) => addRecent(list, m.foodId, m.qty), [] as { id: string; qty: number }[]);
    return usualFoods(foods, hero.favoriteFoods, [...(hero.recentFoods ?? []), ...recent]);
  }, [foods, hero.favoriteFoods, hero.recentFoods, saved?.meals]);

  useEffect(() => ref.current?.showModal(), []);
  // Each step starts at the top.
  useEffect(() => {
    ref.current?.scrollTo(0, 0);
  }, [chosen]);

  function close() {
    // Lets the window slide away first.
    setLeaving(true);
    setTimeout(() => ref.current?.close(), 240);
  }
  function done() {
    onLogged?.();
    close();
  }
  function back() {
    setGoingBack(true);
    if (chosen) setChosen(undefined);
    else setGroup(undefined);
  }
  const text = search.trim();
  // Typing searches everything. Otherwise show one group at a time.
  const shown = text ? findFoods(foods, text) : foods.filter((f) => f.group === group);

  function choose(food: ListedFood | "new" | "ai", qty = 1) {
    setGoingBack(false);
    setStartQty(qty);
    setChosen(food);
  }

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(e) => {
        // The photo button fires this too when no photo is chosen.
        if (e.target !== ref.current) return;
        e.preventDefault();
        close();
      }}
      aria-labelledby="picker-title"
      className={`sheet ${leaving ? "sheet-leaving" : ""}`}
    >
      <div className="mx-auto max-w-xl space-y-4 px-4">
        <div className="sheet-head">
          {(chosen || (group && !text)) && (
            <button type="button" className="sheet-nav" aria-label="Back" onClick={back}>
              <Icon name="back" />
            </button>
          )}
          <h2 id="picker-title" className="min-w-0 flex-1 font-display text-2xl leading-tight font-semibold break-words">
            {chosen === "ai" ? "Log with AI" : chosen === "new" ? "Add my own food" : chosen ? chosen.name : group && !text ? FOOD_GROUPS[group] : "Add food"}
          </h2>
          <button type="button" className="sheet-nav" aria-label="Close" onClick={close}><Icon name="close" /></button>
        </div>

        {/* A new key per step makes it slide in. Typing must not change it, or the search box loses focus. */}
        <div key={typeof chosen === "object" ? chosen.id : chosen ?? `list ${group}`} className={`space-y-4 ${goingBack ? "step-back" : "step-on"}`}>
        {chosen === "ai" ? (
          <AiMeal startText={describe ?? text} startNow={!!describe} onDone={done} />
        ) : chosen ? (
          <FoodForm key={chosen === "new" ? "new" : chosen.id} food={chosen === "new" ? undefined : chosen} startName={text} startQty={startQty} onDone={done} onBack={back} />
        ) : (
          <>
            <label className="relative block">
              <span className="sr-only">Search foods</span>
              <Icon name="search" className="pointer-events-none absolute inset-y-0 left-3 my-auto size-6 text-mist" />
              <input
                className="field pl-12!"
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                placeholder="Search, like adobo or kanin"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>

            {!group && (
              <button type="button" className="btn ai-btn w-full" onClick={() => choose("ai")}>
                <Icon name="ai" className="size-6 text-glow" />Photo or describe with AI
              </button>
            )}

            {!text && !group && <QuickFoods {...usual} onChoose={choose} />}

            {!text && !group && (
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(FOOD_GROUPS) as FoodGroup[]).map((g) => (
                  <button key={g} type="button" className="food-group" onClick={() => { setGoingBack(false); setGroup(g); }}>
                    <span className="quest-icon"><Icon name={g} className="size-7" /></span>
                    <span className="font-medium">{FOOD_GROUPS[g]}</span>
                  </button>
                ))}
              </div>
            )}

            {shown.length > 0 && (
              <ul className="space-y-2">
                {shown.map((f) => (
                  <li key={f.id}>
                    <button type="button" className="food-row" onClick={() => choose(f)}>
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium break-words">{f.name}</span>
                        <span className="block text-base leading-snug text-mist">{f.portion}</span>
                      </span>
                      <span className="shrink-0 text-right leading-snug tabular-nums">
                        <span className="block">{number.format(f.kcal)} kcal</span>
                        <span className="block text-base text-mist">{f.proteinG} g protein</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {shown.length === 0 && (text || group) && (
              <p className="text-mist">{text ? `No food here matches "${text}". You can add it yourself.` : "Foods you add are kept here, ready for next time."}</p>
            )}

            <button type="button" className="btn w-full" onClick={() => choose("new")}>
              <Icon name="plus" className="size-6 text-glow" />Add my own food
            </button>
            <p className="text-base text-mist">Numbers are estimates for a typical serving. Recipes and oil change them, and you can correct any food after you tap it.</p>
          </>
        )}
        </div>
      </div>
    </dialog>
  );
}

/** Favorites and recents. The plus button logs one right away, and the window stays open for more. */
function QuickFoods({ favorites, recent, onChoose }: { favorites: UsualFood[]; recent: UsualFood[]; onChoose: (food: ListedFood, qty: number) => void }) {
  const { addMeal } = useGame();
  // A failed food keeps its id, so trying again can't log it twice.
  const pending = useRef<Record<string, string>>({});
  const [busy, setBusy] = useState<string>();
  const [added, setAdded] = useState<{ id: string; text: string }>();
  const [error, setError] = useState("");

  async function quickAdd({ food, qty }: UsualFood) {
    const key = `${food.id} ${qty}`;
    const mealId = (pending.current[key] ??= crypto.randomUUID());
    setBusy(food.id);
    setAdded(undefined);
    setError("");
    try {
      await addMeal(mealId, food, qty);
      delete pending.current[key];
      const { kcal, proteinG } = mealOf(mealId, food, qty);
      setAdded({ id: food.id, text: `Added ${food.name}: ${number.format(kcal)} kcal, ${number.format(proteinG)} g protein.` });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(undefined);
    }
  }

  const section = (title: string, icon: IconName, items: UsualFood[]) =>
    items.length > 0 && (
      <section>
        <h3 className="mb-2 flex items-center gap-2 font-display font-semibold">
          <Icon name={icon} className={`size-5 ${icon === "starred" ? "text-gold" : "text-glow"}`} />{title}
        </h3>
        <ul className="space-y-2">
          {items.map((item) => {
            const { food, qty } = item;
            const { kcal, proteinG } = mealOf("", food, qty);
            return (
              <li key={food.id} className="flex">
                <button type="button" className="food-row min-w-0 flex-1" onClick={() => onChoose(food, qty)}>
                  <span className="min-w-0">
                    <span className="block font-medium break-words">{food.name}{qty !== 1 && <span className="text-mist"> × {qty}</span>}</span>
                    <span className="block text-base leading-snug text-mist tabular-nums">{number.format(kcal)} kcal, {number.format(proteinG)} g protein</span>
                  </span>
                </button>
                <button type="button" className="quick-add" aria-label={`Log ${food.name} now`} disabled={busy !== undefined} onClick={() => quickAdd(item)}>
                  <Icon name={added?.id === food.id ? "check" : "add"} />
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    );

  if (!favorites.length && !recent.length) return null;
  return (
    <div className="space-y-4">
      {section("Favorites", "starred", favorites)}
      {section("Recent", "recent", recent)}
      <div role="status" className={added ? "quick-news" : ""}>{added?.text}</div>
      <ErrorText>{error}</ErrorText>
      <h3 className="font-display font-semibold">All foods</h3>
    </div>
  );
}

type Errors = Partial<Record<keyof Food, string>>;

function FoodForm({ food, startName, startQty, onDone, onBack }: { food?: ListedFood; startName: string; startQty: number; onDone: () => void; onBack: () => void }) {
  const { hero, addMeal } = useGame();
  // Kept for the life of the form, so trying again can't log or save anything twice.
  const [ids] = useState(() => ({ meal: crypto.randomUUID(), food: food?.id ?? crypto.randomUUID() }));
  const [typed, setTyped] = useState({
    name: food?.name ?? startName,
    portion: food?.portion ?? "",
    kcal: food ? String(food.kcal) : "",
    proteinG: food ? String(food.proteinG) : "",
  });
  const [qty, setQty] = useState(startQty);
  const [editing, setEditing] = useState(!food);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sure, setSure] = useState(false);

  const parsed = foodSchema.safeParse({ ...typed, id: ids.food, kcal: parseAmount(typed.kcal), proteinG: parseAmount(typed.proteinG) });
  const preview = parsed.success ? mealOf(ids.meal, parsed.data, qty) : null;
  const starter = !!food && isStarter(food.id);
  const starred = !!food && !!hero.favoriteFoods?.includes(food.id);
  const kept = !!food && !!hero.foods?.some((f) => f.id === food.id);

  const field = (key: keyof typeof typed) => ({
    value: typed[key],
    error: errors[key],
    autoComplete: "off",
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      setTyped((t) => ({ ...t, [key]: e.target.value }));
      setErrors((old) => ({ ...old, [key]: undefined }));
    },
  });

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!parsed.success) {
      const found: Errors = {};
      for (const issue of parsed.error.issues) found[issue.path[0] as keyof Food] ??= issue.message;
      setErrors(found);
      setEditing(true);
      return;
    }
    const next = parsed.data;
    const changed = !food || (["name", "portion", "kcal", "proteinG"] as const).some((k) => next[k] !== food[k]);
    run(async () => {
      if (changed) await saveFood(next);
      await addMeal(ids.meal, next, qty);
      onDone();
    });
  }

  function star() {
    run(async () => {
      await api("/api/foods", { method: "POST", body: { favorite: ids.food, on: !starred } });
      setBusy(false);
    });
  }

  function forget() {
    if (!starter && !sure) return setSure(true);
    run(async () => {
      await api("/api/foods", { method: "POST", body: { remove: ids.food } });
      onBack();
    });
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      {!editing && <p className="text-mist">1 portion is {typed.portion}.</p>}

      {editing && (
        <div className="space-y-4">
          {!starter && <Field label="Food name" placeholder="Like Nanay's adobo" maxLength={50} {...field("name")} />}
          {!starter && <Field label="One portion is" placeholder="Like 1 cup or 1 piece" maxLength={60} {...field("portion")} />}
          {starter && <p className="text-mist">1 portion is {typed.portion}.</p>}
          <div className="grid grid-cols-2 items-start gap-3">
            <Field label="Calories" unit="kcal" inputMode="decimal" {...field("kcal")} />
            <Field label="Protein" unit="g" inputMode="decimal" {...field("proteinG")} />
          </div>
          <p className="text-base text-mist">
            {food ? "These are for 1 portion. Changes are remembered for next time." : "Enter the numbers for 1 portion. Food labels list both. It's saved in My foods for next time."}
          </p>
        </div>
      )}

      <div>
        <p id="qty-label" className="mb-1.5 font-medium">How many portions?</p>
        <div role="group" aria-labelledby="qty-label" className="flex items-stretch gap-2">
          <button type="button" className="btn w-16 px-0!" aria-label="Less" disabled={qty <= QTY.min} onClick={() => setQty(qty - QTY.step)}><Icon name="minus" /></button>
          <output className="readout grid flex-1 place-items-center border-l-line! font-display text-4xl font-bold tabular-nums">{qty}</output>
          <button type="button" className="btn w-16 px-0!" aria-label="More" disabled={qty >= QTY.max} onClick={() => setQty(qty + QTY.step)}><Icon name="add" /></button>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-2">
        {([["calories", "Calories", preview && number.format(preview.kcal), "kcal"], ["protein", "Protein", preview && number.format(preview.proteinG), "g"]] as const).map(([icon, label, value, unit]) => (
          <div key={icon} className="readout">
            <dt className="flex items-center gap-2 text-mist"><Icon name={icon} className="size-5 text-glow" />{label}</dt>
            <dd className="mt-1 font-display text-3xl font-semibold tabular-nums">{value ?? "–"} <span className="text-lg text-mist">{unit}</span></dd>
          </div>
        ))}
      </dl>

      <ErrorText>{error}</ErrorText>
      <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Saving…" : "Add to today"}</button>

      {food && (
        <div className="flex flex-wrap gap-x-6">
          <button type="button" className="text-link" aria-pressed={starred} disabled={busy} onClick={star}>
            <Icon name={starred ? "starred" : "star"} className={`size-5 ${starred ? "text-gold" : ""}`} />Favorite
          </button>
          {!editing && (
            <button type="button" className="text-link" onClick={() => setEditing(true)}>
              <Icon name="edit" className="size-5" />{starter ? "Correct the numbers" : "Edit this food"}
            </button>
          )}
          {kept && (
            <button type="button" className="text-link" disabled={busy} onClick={forget}>
              <Icon name={starter ? "undo" : "close"} className="size-5" />
              {starter ? "Back to the original numbers" : sure ? "Tap again to delete" : "Delete this food"}
            </button>
          )}
        </div>
      )}
    </form>
  );
}
