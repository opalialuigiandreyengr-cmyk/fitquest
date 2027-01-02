"use client";

import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { useEffect, useState } from "react";
import { GateScene } from "@/components/art/gate-scene";
import { GoogleMark, Icon } from "@/components/icons";
import { useSession } from "@/components/session";
import { ErrorText, Panel } from "@/components/ui";
import { firebase, leave } from "@/lib/client";

export default function Home() {
  const session = useSession();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // Set after deleting the account.
  const [note, setNote] = useState("");
  useEffect(() => {
    const deleted = new URLSearchParams(location.search).get("deleted");
    if (deleted !== null) setNote(deleted ? "All your records are deleted. Your FitQuest sign-in couldn't be removed, but nothing is saved under it." : "Your account and all your records are deleted.");
  }, []);

  // The opening scene covers these.
  if (["loading", "ready", "needsHero"].includes(session.status)) return null;

  async function signIn() {
    setBusy(true);
    setError("");
    try {
      await signInWithPopup(firebase().auth, new GoogleAuthProvider());
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === "auth/popup-blocked") setError("Your browser blocked the sign-in window. Allow pop-ups and try again.");
      else if (code !== "auth/popup-closed-by-user" && code !== "auth/cancelled-popup-request")
        setError("Sign-in didn't work. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <GateScene className="-mx-4 -mt-5" />
      <header className="relative -mt-16">
        <p className="title-name font-display text-6xl font-bold tracking-tight sm:text-7xl">
          Fit<span className="text-glow">Quest</span>
        </p>
        <p className="mt-2 max-w-md text-xl text-mist">Your body is the character. Every walk, meal and workout levels it up.</p>
      </header>

      <Panel lit className="space-y-4">
        {session.status === "unconfigured" && (
          <>
            <h1 className="font-display text-xl font-semibold">Firebase isn't connected yet</h1>
            <p>Add your Firebase settings to <code>.env.local</code> and restart. The README has the steps.</p>
          </>
        )}
        {session.status === "signedOut" && (
          <>
            {note && <p role="status" className="flex gap-3"><Icon name="check" className="mt-0.5 size-6 shrink-0 text-glow" />{note}</p>}
            <h1 className="font-display text-xl font-semibold">A new quest is available</h1>
            <p>Build the discipline to reach your goal weight. Setup takes about three minutes.</p>
            <button className="btn btn-primary w-full" onClick={signIn} disabled={busy}>
              <GoogleMark />
              {busy ? "Signing in…" : "Continue with Google"}
            </button>
            <ErrorText>{error}</ErrorText>
            <p className="text-base text-mist">Free, for adults 18 and over. It gives estimates, not medical advice.</p>
            <details className="text-base text-mist">
              <summary className="text-link cursor-pointer">What happens to my data?</summary>
              <ul className="mt-1 list-disc space-y-1 pl-5">
                <li>Your profile, health answers and logs are saved in FitQuest's database at Google Firebase.</li>
                <li>Other players can't see them. The person who runs FitQuest can technically open the database.</li>
                <li>Nothing goes to an AI unless you add your own AI key and use it. Recorded routes load their street map from OpenFreeMap.</li>
                <li>You can download everything, or delete your account and all its records, in Settings.</li>
              </ul>
            </details>
          </>
        )}
        {session.status === "denied" && (
          <>
            <h1 className="flex items-center gap-3 font-display text-xl font-semibold"><Icon name="lock" className="size-7 text-glow" />This gate is locked</h1>
            <p>FitQuest is closed to new players right now, and {session.user.email} isn't on the guest list.</p>
            <button className="btn w-full" onClick={leave}>Use another account</button>
          </>
        )}
        {session.status === "error" && (
          <>
            <h1 className="flex items-center gap-3 font-display text-xl font-semibold"><Icon name="warning" className="size-7 text-gold" />Connection lost</h1>
            <p>{session.message}</p>
            <button className="btn btn-primary w-full" onClick={session.retry}>Try again</button>
            <button className="btn w-full" onClick={leave}>Sign out</button>
          </>
        )}
      </Panel>
    </div>
  );
}
