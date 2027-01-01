"use client";

import { GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";
import { useState } from "react";
import { useHomeRedirect, useSession } from "@/components/session";
import { ErrorText, Loading, Panel } from "@/components/ui";
import { firebase } from "@/lib/client";

export default function Home() {
  const session = useSession();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useHomeRedirect(session.status === "ready" || session.status === "needsHero" ? "signedOut" : session.status);

  if (["loading", "ready", "needsHero"].includes(session.status)) return <Loading />;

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
    <div className="flex min-h-[80dvh] flex-col justify-center gap-8">
      <header>
        <p className="font-display text-6xl font-bold tracking-tight sm:text-7xl">
          Fit<span className="text-glow">Quest</span>
        </p>
        <p className="mt-3 max-w-md text-xl text-mist">Your body is the character. Every walk, meal and workout levels it up.</p>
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
            <h1 className="font-display text-xl font-semibold">A new quest is available</h1>
            <p>Build the discipline to reach your goal weight. Setup takes about three minutes.</p>
            <button className="btn btn-primary w-full" onClick={signIn} disabled={busy}>
              {busy ? "Signing in…" : "Continue with Google"}
            </button>
            <ErrorText>{error}</ErrorText>
          </>
        )}
        {session.status === "denied" && (
          <>
            <h1 className="font-display text-xl font-semibold">This gate is locked</h1>
            <p>FitQuest is invite-only for now, and {session.user.email} isn't on the guest list.</p>
            <button className="btn w-full" onClick={() => signOut(firebase().auth)}>Use another account</button>
          </>
        )}
        {session.status === "error" && (
          <>
            <h1 className="font-display text-xl font-semibold">Connection lost</h1>
            <p>{session.message}</p>
            <button className="btn btn-primary w-full" onClick={session.retry}>Try again</button>
            <button className="btn w-full" onClick={() => signOut(firebase().auth)}>Sign out</button>
          </>
        )}
      </Panel>
    </div>
  );
}
