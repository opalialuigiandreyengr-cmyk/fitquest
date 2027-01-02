"use client";

import "@/lib/effects";
import { onAuthStateChanged, type User } from "firebase/auth";
import { disableNetwork, doc, enableNetwork, onSnapshot } from "firebase/firestore";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { api, firebase, isConfigured, isErasing } from "@/lib/client";
import type { Hero } from "@/lib/hero";
import type { AuraId, BladeId, OutfitId } from "@/lib/shop";
import { bodyOf, showTheme, type BodyId } from "@/lib/look";
import { keepOffline } from "@/lib/offline";
import { openOutbox } from "@/lib/outbox";
import { refreshPhone } from "@/lib/push";
import { OfflineNote } from "./offline-note";
import { Splash } from "./splash";

type Session =
  | { status: "unconfigured" | "loading" | "signedOut" }
  | { status: "denied"; user: User }
  | { status: "error"; user: User; message: string }
  | { status: "needsHero"; user: User }
  | { status: "ready"; user: User; hero: Hero };

const Context = createContext<Session & { retry: () => void }>({ status: "loading", retry: () => {} });
export const useSession = () => useContext(Context);
/** What the hero wears. A `look` from the shop shows something else, and null in it means the original. */
export function useGear(look: { aura?: string | null; blade?: string | null; outfit?: string | null } = {}) {
  const session = useSession();
  const { wearing, blade, outfit } = (session.status === "ready" && session.hero.shop) || {};
  return {
    aura: (look.aura === undefined ? wearing : look.aura) as AuraId | null | undefined,
    blade: (look.blade === undefined ? blade : look.blade) as BladeId | null | undefined,
    body: session.status === "ready" ? bodyOf(session.hero) : ("man" as BodyId),
    outfit: (look.outfit === undefined ? outfit : look.outfit) as OutfitId | null | undefined,
  };
}

/** Where someone may be. Null means wherever they are is fine. */
function rightPlace(status: Session["status"], path: string): string | null {
  const lobby = path === "/" || path === "/awaken";
  if (status === "loading") return null;
  if (status === "ready") return lobby ? "/quests" : null;
  const only = status === "needsHero" ? "/awaken" : "/";
  return path === only ? null : only;
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session>({ status: isConfigured ? "loading" : "unconfigured" });
  const [attempt, setAttempt] = useState(0);
  // How far the opening has really got, in percent: 20 code loaded, 55 signed in, 100 hero ready.
  const [step, setStep] = useState(0);
  const router = useRouter();
  const moveTo = rightPlace(session.status, usePathname());

  useEffect(() => {
    if (moveTo) router.replace(moveTo);
  }, [moveTo, router]);

  useEffect(() => {
    if (!isConfigured) return;
    setStep(20);
    const { auth, db } = firebase();
    let stopHero = () => {};
    // Tells Firestore at once, or it waits about ten seconds before using the phone's copy.
    const follow = () => void (navigator.onLine ? enableNetwork(db) : disableNetwork(db)).catch(() => {});
    if (!navigator.onLine) follow();
    addEventListener("online", follow);
    addEventListener("offline", follow);
    let run = 0;

    const stopAuth = onAuthStateChanged(auth, (user) => {
      const mine = ++run;
      stopHero();
      if (!user) return setSession({ status: "signedOut" });
      setSession({ status: "loading" });
      setStep(55);

      // The guest check and the hero load at the same time. The hero can show first, because every
      // save checks the guest list on the server anyway.
      let allowed: boolean | undefined;
      let hero: Hero | null | undefined;
      const decide = () => {
        if (allowed === false) {
          stopHero();
          setSession({ status: "denied", user });
        } else if (hero) setSession({ status: "ready", user, hero });
        else if (hero === null && allowed) setSession({ status: "needsHero", user });
      };
      const fail = async (message: string) => {
        // Without internet this fails at once. Give the phone's own copy a moment to load first.
        for (let i = 0; i < 30 && hero === undefined; i++) await new Promise((r) => setTimeout(r, 100));
        if (mine === run && !hero) setSession({ status: "error", user, message });
      };

      stopHero = onSnapshot(
        doc(db, "users", user.uid),
        (snap) => {
          if (isErasing()) return;
          // An empty result from the local cache doesn't prove the hero is missing.
          if (!snap.exists() && snap.metadata.fromCache) return;
          hero = snap.exists() ? (snap.data() as Hero) : null;
          decide();
        },
        () => fail("Your hero data couldn't be loaded."),
      );
      api<{ allowed: boolean }>("/api/session").then(
        (r) => {
          if (mine !== run) return;
          allowed = r.allowed;
          decide();
        },
        (e: Error) => fail(e.message),
      );
    });

    return () => {
      run++;
      removeEventListener("online", follow);
      removeEventListener("offline", follow);
      stopAuth();
      stopHero();
    };
  }, [attempt]);

  // Tapping a reminder while the app is open.
  useEffect(() => {
    const open = (e: MessageEvent) => { if (typeof e.data?.open === "string") router.push(e.data.open); };
    navigator.serviceWorker?.addEventListener("message", open);
    return () => navigator.serviceWorker?.removeEventListener("message", open);
  }, [router]);

  // Phones sometimes replace the address that reminders go to.
  const reminded = session.status === "ready" && !!session.hero.reminders?.on;
  useEffect(() => { if (reminded) refreshPhone(); }, [reminded]);

  // Entries made without internet are sent from any screen.
  const account = session.status === "ready" ? session.user.uid : "";
  useEffect(() => { if (account) openOutbox(account); }, [account]);

  // Another phone may have changed the colours. Before that, the phone's own choice shows.
  const theme = session.status === "ready" ? session.hero.look?.theme ?? "blue" : session.status === "signedOut" || session.status === "needsHero" ? "blue" : undefined;
  useEffect(() => { if (theme) showTheme(theme); }, [theme]);

  // Once the app is open, so it never slows the start.
  const ready = session.status === "ready";
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(keepOffline, 3000);
    return () => clearTimeout(timer);
  }, [ready]);

  return (
    <Context.Provider value={{ ...session, retry: () => setAttempt((n) => n + 1) }}>
      {children}
      <OfflineNote />
      <Splash done={session.status !== "loading" && !moveTo} step={step} />
    </Context.Provider>
  );
}
