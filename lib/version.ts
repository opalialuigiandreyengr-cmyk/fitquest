/** Set when the app is built, so an open app can tell that a newer one is live. */
export const VERSION = process.env.NEXT_PUBLIC_VERSION || "dev";

/** True when a newer FitQuest has been published since this one was opened. */
export async function hasUpdate(): Promise<boolean> {
  let live: string;
  try {
    const res = await fetch("/api/version", { cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error();
    live = (await res.json()).version;
  } catch {
    throw new Error("Can't reach FitQuest. Check your connection.");
  }
  return live !== VERSION;
}
