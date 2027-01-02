"use client";

import { useEffect, useState } from "react";
import { HunterPortrait } from "@/components/art/hunter-portrait";
import { finishSaving } from "@/components/coach-chat";
import { RowButton, RowLink, Rows } from "@/components/rows";
import { SubScreen } from "@/components/screen";
import { useSession } from "@/components/session";
import { ErrorText } from "@/components/ui";
import { api, leave } from "@/lib/client";
import { setEffects, useEffects } from "@/lib/effects";
import { xpToNext } from "@/lib/game";
import { THEMES } from "@/lib/look";
import { keepOffline, offlineReady } from "@/lib/offline";
import { finishSending } from "@/lib/outbox";
import { hasUpdate, VERSION } from "@/lib/version";

export default function Settings() {
  const session = useSession();
  const effects = useEffects();
  const [ai, setAi] = useState("");
  const [offline, setOffline] = useState("Checking…");
  const [update, setUpdate] = useState("");
  const [sure, setSure] = useState(false);
  const [error, setError] = useState("");
  const [leaving, setLeaving] = useState<"saving" | "chat" | "entries">();
  const ready = session.status === "ready";

  useEffect(() => {
    if (!ready) return;
    // The row still opens without this, and the next screen explains any problem.
    api<{ saved: boolean }>("/api/ai/key").then((r) => setAi(r.saved ? "On" : "Not set up"), () => {});
  }, [ready]);

  useEffect(() => {
    const look = async () => {
      const kept = await offlineReady().catch(() => null);
      setOffline(kept ? "Ready" : kept === null ? "Not on this browser" : "Getting ready…");
    };
    look();
    const timer = setInterval(look, 2000);
    return () => clearInterval(timer);
  }, []);

  if (!ready) return null;
  const { profile, progress } = session.hero;

  async function checkUpdate() {
    setUpdate("Checking…");
    setError("");
    try {
      if (await hasUpdate()) return location.reload();
      setUpdate("You have the latest");
    } catch (e) {
      setUpdate("");
      setError((e as Error).message);
    }
  }

  async function signOut() {
    if (!sure) return setSure(true);
    if (leaving === "chat" || leaving === "entries") return leave();
    setLeaving("saving");
    // Signing out clears this phone, so everything on it has to be in the account first.
    const [chat, entries] = await Promise.all([finishSaving(session.status === "ready" ? session.user.uid : ""), finishSending()]);
    if (chat && entries) return leave();
    setLeaving(entries ? "chat" : "entries");
  }

  return (
    <SubScreen title="Settings" back="/hero" backLabel="Back to hero">
      <div className="flex items-center gap-4 py-2">
        <HunterPortrait path={profile.path} progress={progress.xp / xpToNext(progress.level)} className="w-24 shrink-0" />
        <div className="min-w-0">
          <p className="font-display text-2xl leading-tight font-semibold break-words">{profile.heroName}</p>
          <p className="text-base break-all text-mist">{session.user.email}</p>
        </div>
      </div>

      <div className="space-y-6">
        <Rows title="Features">
          <RowLink href="/settings/look" icon="star" label="Character and colors" value={THEMES[session.hero.look?.theme ?? "blue"].label} />
          <RowLink href="/settings/ai" icon="ai" label="AI assistant" value={ai} />
          <RowLink href="/settings/reminders" icon="bell" label="Reminders" value={session.hero.reminders?.on ? "On" : "Off"} />
        </Rows>
        <div>
          <Rows title="App">
            <RowButton icon="flame" label="Game effects" value={effects ? "On" : "Off"} onClick={() => setEffects(!effects)} />
            <RowButton icon="offline" label="Opens offline" value={offline} onClick={keepOffline} />
            <RowButton icon="undo" label="Check for updates" value={update || `Version ${VERSION.slice(0, 7)}`} disabled={update === "Checking…"} onClick={checkUpdate} />
          </Rows>
          <ErrorText>{error}</ErrorText>
        </div>
        <div>
          <Rows title="Account">
            <RowLink href="/settings/export" icon="save" label="Save or load my data" />
            <RowLink href="/settings/erase" icon="trash" label="Clear or delete" />
            <RowButton icon="exit" danger disabled={leaving === "saving"} label={leaving === "saving" ? "Signing out…" : leaving ? "Sign out anyway" : sure ? "Tap again to sign out" : "Sign out"} onClick={signOut} />
          </Rows>
          <ErrorText>{leaving === "entries" ? "Some of what you logged hasn't been sent yet, and signing out deletes it. Connect to the internet and wait a moment first." : leaving === "chat" ? "Your last coach chat couldn't be saved, and signing out deletes it from this phone. Check your connection and your chat space in the Coach tab first." : ""}</ErrorText>
        </div>
      </div>
    </SubScreen>
  );
}
