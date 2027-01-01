"use client";

import { onAuthStateChanged, type User } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { api, firebase, isConfigured } from "@/lib/client";
import type { Hero } from "@/lib/hero";
import { Splash } from "./splash";

type Session =
  | { status: "unconfigured" | "loading" | "signedOut" }
  | { status: "denied"; user: User }
  | { status: "error"; user: User; message: string }
  | { status: "needsHero"; user: User }
  | { status: "ready"; user: User; hero: Hero };

const Context = createContext<Session & { retry: () => void }>({ status: "loading", retry: () => {} });
export const useSession = () => useContext(Context);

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
  const router = useRouter();
  const moveTo = rightPlace(session.status, usePathname());

  useEffect(() => {
    if (moveTo) router.replace(moveTo);
  }, [moveTo, router]);

  useEffect(() => {
    if (!isConfigured) return;
    const { auth, db } = firebase();
    let stopHero = () => {};
    let run = 0;

    const stopAuth = onAuthStateChanged(auth, async (user) => {
      const mine = ++run;
      stopHero();
      if (!user) return setSession({ status: "signedOut" });
      setSession({ status: "loading" });
      try {
        const { allowed } = await api<{ allowed: boolean }>("/api/session");
        if (mine !== run) return;
        if (!allowed) return setSession({ status: "denied", user });
        stopHero = onSnapshot(
          doc(db, "users", user.uid),
          (snap) => {
            // An empty result from the local cache doesn't prove the hero is missing.
            if (!snap.exists() && snap.metadata.fromCache) return;
            setSession(
              snap.exists()
                ? { status: "ready", user, hero: snap.data() as Hero }
                : { status: "needsHero", user },
            );
          },
          () => setSession({ status: "error", user, message: "Your hero data couldn't be loaded." }),
        );
      } catch (error) {
        if (mine === run) setSession({ status: "error", user, message: (error as Error).message });
      }
    });

    return () => {
      run++;
      stopAuth();
      stopHero();
    };
  }, [attempt]);

  return (
    <Context.Provider value={{ ...session, retry: () => setAttempt((n) => n + 1) }}>
      {children}
      <Splash done={session.status !== "loading" && !moveTo} />
    </Context.Provider>
  );
}
