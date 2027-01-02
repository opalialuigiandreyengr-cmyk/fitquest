"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { GoalFields } from "@/components/goal-fields";
import { SubScreen } from "@/components/screen";
import { useSession } from "@/components/session";
import { paceText } from "@/components/targets";
import { ErrorText, Panel } from "@/components/ui";
import { goalOf } from "@/lib/body";
import { api } from "@/lib/client";
import { today } from "@/lib/date";
import { goalMismatch, profileSchema, type Profile } from "@/lib/profile";
import { computeTargets } from "@/lib/targets";

export default function GoalPage() {
  const session = useSession();
  if (session.status !== "ready") return null;
  return (
    <SubScreen title="My goal" back="/hero" backLabel="Go back without saving">
      <GoalForm profile={session.hero.profile} />
    </SubScreen>
  );
}

function GoalForm({ profile }: { profile: Profile }) {
  const router = useRouter();
  const [draft, setDraft] = useState({ goal: goalOf(profile) as string, goalWeightKg: String(profile.goalWeightKg) });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [errors]);

  const changed = { ...profile, goal: draft.goal, goalWeightKg: draft.goalWeightKg.replace(",", ".") };
  const same = draft.goal === goalOf(profile) && Number(changed.goalWeightKg) === profile.goalWeightKg;
  const result = profileSchema.safeParse(changed);
  const wrong = result.success && !same ? goalMismatch(result.data, true) : null;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (wrong) return setErrors({ goalWeightKg: wrong });
    if (!result.success) {
      const found: Record<string, string> = {};
      for (const issue of result.error.issues) found[String(issue.path[0])] ??= issue.message;
      setErrors(found);
      // Something else in an old profile may need fixing first.
      if (!found.goal && !found.goalWeightKg) setSaveError(`${Object.values(found)[0]} Fix it in Edit profile first.`);
      return;
    }
    setSaving(true);
    setSaveError("");
    try {
      await api("/api/hero", { method: "PUT", body: result.data });
      router.push("/hero", { transitionTypes: ["pop"] });
    } catch (error) {
      setSaveError((error as Error).message);
      setSaving(false);
    }
  }

  const targets = result.success && !wrong && computeTargets(result.data, today());
  return (
    <form ref={form} onSubmit={save} noValidate>
      <Panel lit className="space-y-6">
        <p>You weigh <strong className="font-semibold">{profile.weightKg} kg</strong> now.</p>
        <GoalFields
          value={{ ...draft, weightKg: String(profile.weightKg), heightCm: String(profile.heightCm), healthFlags: profile.healthFlags }}
          errors={errors}
          onChange={(change) => { setDraft((d) => ({ ...d, ...change })); setErrors({}); }}
        />
        {targets && (
          <div className="readout" role="status">
            <p className="font-medium">{targets.kcal.toLocaleString("en-PH")} kcal and {targets.proteinG} g protein a day</p>
            <p className="text-base leading-snug text-mist">{paceText(targets)}</p>
          </div>
        )}
        <ErrorText>{saveError}</ErrorText>
        <button type="submit" className="btn btn-primary w-full" disabled={saving}>{saving ? "Saving…" : "Save goal"}</button>
      </Panel>
    </form>
  );
}
