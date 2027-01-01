"use client";

import { signOut } from "firebase/auth";
import { useEffect, useState } from "react";
import { HunterPortrait } from "@/components/art/hunter-portrait";
import { RowButton, RowLink, Rows } from "@/components/rows";
import { SubScreen } from "@/components/screen";
import { useSession } from "@/components/session";
import { ErrorText } from "@/components/ui";
import { api, firebase } from "@/lib/client";
import { xpToNext } from "@/lib/game";
import { hasUpdate, VERSION } from "@/lib/version";

export default function Settings() {
  const session = useSession();
  const [ai, setAi] = useState("");
  const [update, setUpdate] = useState("");
  const [sure, setSure] = useState(false);
  const [error, setError] = useState("");
  const ready = session.status === "ready";

  useEffect(() => {
    if (!ready) return;
    // The row still opens without this, and the next screen explains any problem.
    api<{ saved: boolean }>("/api/ai/key").then((r) => setAi(r.saved ? "On" : "Not set up"), () => {});
  }, [ready]);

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
          <RowLink href="/settings/ai" icon="ai" label="AI assistant" value={ai} />
        </Rows>
        <div>
          <Rows title="App">
            <RowButton icon="undo" label="Check for updates" value={update || `Version ${VERSION.slice(0, 7)}`} disabled={update === "Checking…"} onClick={checkUpdate} />
          </Rows>
          <ErrorText>{error}</ErrorText>
        </div>
        <Rows title="Account">
          <RowButton icon="exit" danger label={sure ? "Tap again to sign out" : "Sign out"} onClick={() => (sure ? signOut(firebase().auth) : setSure(true))} />
        </Rows>
      </div>
    </SubScreen>
  );
}
