"use client";

import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { goalLabel, goalOf, showsBmi } from "@/lib/body";
import { api } from "@/lib/client";
import { today } from "@/lib/date";
import { plannedSleepHours } from "@/lib/game";
import {
  ACTIVITY, DAYS, DIETS, EQUIPMENT, EXPERIENCE, HEALTH_FLAGS, PATHS, SEXES, STEP_SCHEMAS,
  goalMismatch, profileSchema, type Profile,
} from "@/lib/profile";
import { computeTargets } from "@/lib/targets";
import { BodyStatus } from "./body-status";
import { GoalFields } from "./goal-fields";
import { Icon, type IconName } from "./icons";
import { DoctorNote, paceText, TargetList } from "./targets";
import { Choices, ErrorText, Field, Panel } from "./ui";

type Draft = { [K in keyof Profile]-?: Profile[K] extends unknown[] ? string[] : string };

const EMPTY: Draft = {
  heroName: "", path: "", birthDate: "", sex: "", heightCm: "", weightKg: "", goal: "", goalWeightKg: "",
  activity: "", experience: "", equipment: [], trainingDays: [], sessionMinutes: "30", injuries: "",
  diet: "none", allergies: "", sleepTime: "23:00", wakeTime: "06:00", healthFlags: [],
};

const TITLES = ["Name your hero", "Your body", "Your training", "Food and sleep", "Health check", "System analysis"];
const STEP_ICONS: IconName[] = ["name", "target", "train", "food", "health", "scan"];
const PATH_OPTIONS = Object.fromEntries(
  Object.entries(PATHS).map(([key, path]) => [key, { ...path, icon: key as IconName }]),
);
const MINUTES = { "15": "15 min", "30": "30 min", "45": "45 min", "60": "60 min" };

/** Lets people type a decimal comma. */
const clean = (d: Draft) => {
  const dot = (text: string) => text.trim().replace(",", ".");
  return { ...d, heightCm: dot(d.heightCm), weightKg: dot(d.weightKg), goalWeightKg: dot(d.goalWeightKg) };
};

function toDraft(p: Profile): Draft {
  return Object.fromEntries(
    Object.entries({ ...p, goal: goalOf(p) }).map(([k, v]) => [k, Array.isArray(v) ? v : String(v)]),
  ) as Draft;
}

export function HeroForm({ initial, onSaved }: { initial?: Profile; onSaved: () => void }) {
  const [draft, setDraft] = useState<Draft>(initial ? toDraft(initial) : EMPTY);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const form = useRef<HTMLFormElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (step > 0) title.current?.focus();
    window.scrollTo(0, 0);
  }, [step]);

  useEffect(() => {
    form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [errors]);

  const set = (key: keyof Draft) => (value: string | string[]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setErrors(({ [key]: _, ...rest }) => rest);
  };
  const text = (key: keyof Draft) => ({
    value: draft[key] as string,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(key)(e.target.value),
    error: errors[key],
  });
  const choice = (key: keyof Draft) => ({ value: draft[key], onChange: set(key), error: errors[key] });

  const review = step === STEP_SCHEMAS.length;
  const profile = review ? profileSchema.safeParse(clean(draft)).data : undefined;
  const targets = profile && computeTargets(profile, today());

  async function next(e: React.FormEvent) {
    e.preventDefault();
    if (!review) {
      const result = (STEP_SCHEMAS[step] as z.ZodType).safeParse(clean(draft));
      const found: Record<string, string> = {};
      if (step === 1 && result.success && (draft.goal !== (initial && goalOf(initial)) || draft.goalWeightKg !== String(initial?.goalWeightKg))) {
        const wrong = goalMismatch(result.data as Profile, true);
        if (wrong) return setErrors({ goalWeightKg: wrong });
      }
      if (result.success) return setStep(step + 1);
      for (const issue of result.error.issues) found[String(issue.path[0])] ??= issue.message;
      return setErrors(found);
    }
    setSaving(true);
    setSaveError("");
    try {
      await api("/api/hero", { method: "PUT", body: profile });
      onSaved();
    } catch (error) {
      setSaveError((error as Error).message);
      setSaving(false);
    }
  }

  return (
    <form ref={form} onSubmit={next} noValidate>
      <div className="mb-4 flex items-center gap-3">
        <div className="flex flex-1 gap-1" aria-hidden>
          {TITLES.map((t, i) => (
            <span key={t} className={`h-1 flex-1 ${i <= step ? "bg-glow" : "bg-line"}`} />
          ))}
        </div>
        <span className="text-base text-mist">Step {step + 1} of {TITLES.length}</span>
      </div>

      <Panel key={step} lit className="space-y-6">
        <div className="hud-title">
          <span className="icon-plate"><Icon name={STEP_ICONS[step]} className="size-5" /></span>
          <h1 ref={title} tabIndex={-1} className="font-display text-2xl font-semibold outline-none">{TITLES[step]}</h1>
        </div>

        {step === 0 && (
          <>
            <Field label="Hero name" autoComplete="off" maxLength={24} {...text("heroName")} />
            <Choices label="Path" hint="This shapes your starting stats and quests. You can change it later." options={PATH_OPTIONS} columns="grid-cols-1" {...choice("path")} />
          </>
        )}

        {step === 1 && (
          <>
            <Field label="Birth date" type="date" autoComplete="bday" {...text("birthDate")} />
            <Choices label="Sex" hint="Used by the calorie formula." options={SEXES} {...choice("sex")} />
            <Field label="Height" unit="cm" inputMode="decimal" autoComplete="off" {...text("heightCm")} />
            <Field label="Current weight" unit="kg" inputMode="decimal" autoComplete="off" {...text("weightKg")} />
            <GoalFields
              value={draft}
              errors={errors}
              onChange={(change) => {
                setDraft((d) => ({ ...d, ...change }));
                setErrors(({ goal: _, goalWeightKg: __, ...rest }) => rest);
              }}
            />
          </>
        )}

        {step === 2 && (
          <>
            <Choices label="Your usual day" options={ACTIVITY} columns="grid-cols-1 sm:grid-cols-2" {...choice("activity")} />
            <Choices label="Workout experience" options={EXPERIENCE} columns="grid-cols-1 sm:grid-cols-3" {...choice("experience")} />
            <Choices label="Equipment you can use" hint="Leave empty for bodyweight only." options={EQUIPMENT} {...choice("equipment")} />
            <Choices label="Training days" options={DAYS} columns="grid-cols-4 sm:grid-cols-7" {...choice("trainingDays")} />
            <Choices label="Time per workout" options={/* The coach can set lengths in between. */ { ...MINUTES, ...(Number(draft.sessionMinutes) && { [draft.sessionMinutes]: `${draft.sessionMinutes} min` }) }} columns="grid-cols-2 sm:grid-cols-4" {...choice("sessionMinutes")} />
            <Field label="Injuries or moves to avoid" hint="Optional. For example: bad left knee, no jumping." maxLength={300} {...text("injuries")} />
          </>
        )}

        {step === 3 && (
          <>
            <Choices label="How you eat" options={DIETS} {...choice("diet")} />
            <Field label="Allergies or foods you avoid" hint="Optional. For example: shrimp, peanuts." maxLength={300} {...text("allergies")} />
            <div className="grid grid-cols-2 gap-4">
              <Field label="Bedtime" type="time" {...text("sleepTime")} />
              <Field label="Wake time" type="time" {...text("wakeTime")} />
            </div>
            <p className="text-mist">
              That's {Math.round(plannedSleepHours(draft.sleepTime, draft.wakeTime) * 10) / 10 || 0} hours. Most adults need 7 to 9.
            </p>
          </>
        )}

        {step === 4 && (
          <Choices
            label="Do any of these apply to you?"
            hint="Pick all that apply, or continue if none do. This keeps your targets safe."
            options={HEALTH_FLAGS}
            columns="grid-cols-1"
            {...choice("healthFlags")}
          />
        )}

        {review && targets && (
          <>
            <p>{profile.heroName}, your main goal is to <strong className="font-semibold text-glow">{goalLabel(profile).toLowerCase()}</strong>. These are your daily targets.</p>
            <TargetList targets={targets} />
            <p>{paceText(targets)}</p>
            {showsBmi(profile) && (
              <div className="border-t-2 border-line pt-5">
                <BodyStatus kg={profile.weightKg} heightCm={profile.heightCm} goalKg={profile.goalWeightKg} />
              </div>
            )}
            {targets.seeDoctor && <DoctorNote />}
            <p className="text-base text-mist">These are estimates from standard formulas, not medical advice.</p>
          </>
        )}

        <ErrorText>{saveError}</ErrorText>
        <div className="flex gap-3">
          {step > 0 && (
            <button type="button" className="btn" disabled={saving} onClick={() => setStep(step - 1)}><Icon name="back" className="size-5" />Back</button>
          )}
          <button type="submit" className="btn btn-primary flex-1" disabled={saving}>
            {!review ? "Continue" : saving ? "Saving…" : initial ? "Save changes" : "Begin my quest"}
            <Icon name="next" className="size-5" />
          </button>
        </div>
      </Panel>
    </form>
  );
}
