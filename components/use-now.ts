"use client";

import { useEffect, useState } from "react";

/** The time now, kept fresh while the screen is open and right after coming back to it. */
export function useNow(every = 5000) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const update = () => setNow(Date.now());
    const timer = setInterval(update, every);
    document.addEventListener("visibilitychange", update);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", update); };
  }, [every]);
  return now;
}
