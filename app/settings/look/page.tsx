"use client";

import { useState } from "react";
import { HunterPortrait } from "@/components/art/hunter-portrait";
import { Icon } from "@/components/icons";
import { SubScreen } from "@/components/screen";
import { useSession } from "@/components/session";
import { ErrorText, Panel, PanelTitle } from "@/components/ui";
import { api } from "@/lib/client";
import { BODIES, bodyOf, showTheme, THEMES, type BodyId, type Look, type ThemeId } from "@/lib/look";

export default function LookPage() {
  const session = useSession();
  // Shows at once, and goes back if it can't be saved.
  const [picked, setPicked] = useState<Look>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (session.status !== "ready") return null;
  const { hero } = session;
  const body = picked.body ?? bodyOf(hero), theme = picked.theme ?? hero.look?.theme ?? "blue";

  async function pick(change: Look) {
    setBusy(true);
    setError("");
    setPicked(change);
    if (change.theme) showTheme(change.theme);
    try {
      await api("/api/look", { method: "POST", body: change });
    } catch (e) {
      setPicked({});
      if (change.theme) showTheme(hero.look?.theme);
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <SubScreen title="Character and colors" back="/settings" backLabel="Back to settings">
      <div className="space-y-5">
        <Panel lit className="space-y-4">
          <PanelTitle icon="vanguard">Your character</PanelTitle>
          <div role="group" aria-label="Your character" className="grid grid-cols-2 gap-3">
            {(Object.keys(BODIES) as BodyId[]).map((id) => (
              <button key={id} type="button" className="look-card" aria-pressed={body === id} disabled={busy} onClick={() => body !== id && pick({ body: id })}>
                <HunterPortrait path={hero.profile.path} progress={1} body={id} className="w-full" />
                <span className="flex items-center justify-center gap-1.5 font-display text-lg font-semibold">{body === id && <Icon name="check" className="size-5 text-gold" />}{BODIES[id]}</span>
              </button>
            ))}
          </div>
          <p className="text-base text-mist">This only changes the drawing. Your blades and outfits fit both, and your calorie target stays the same.</p>
        </Panel>
        <Panel className="space-y-4">
          <PanelTitle icon="star">App colors</PanelTitle>
          <div role="group" aria-label="App colors" className="grid grid-cols-2 gap-3">
            {(Object.keys(THEMES) as ThemeId[]).map((id) => (
              <button key={id} type="button" className="look-card" aria-pressed={theme === id} disabled={busy} onClick={() => theme !== id && pick({ theme: id })}>
                <i aria-hidden className="look-dot" style={{ background: `linear-gradient(118deg, ${THEMES[id].dot[0]} 0 48%, ${THEMES[id].dot[1]} 48.6%)` }} />
                <span className="flex items-center justify-center gap-1.5 font-display font-semibold">{theme === id && <Icon name="check" className="size-5 shrink-0 text-gold" />}{THEMES[id].label}</span>
              </button>
            ))}
          </div>
        </Panel>
        <ErrorText>{error}</ErrorText>
      </div>
    </SubScreen>
  );
}
