"use client";

import { useEffect, useState } from "react";
import { wakeSound } from "@/lib/sound";
import { Icon } from "./icons";

const number = new Intl.NumberFormat("en-PH");

/** A price button that asks twice, and says what is missing. */
export function Buy({ price, gold, busy, label, word, onBuy }: { /** Shown before the price. */ word?: string; price: number; gold: number; busy: boolean; label: string; onBuy: () => void }) {
  const [sure, setSure] = useState(false);
  useEffect(() => {
    if (!sure) return;
    const timer = setTimeout(() => setSure(false), 5000);
    return () => clearTimeout(timer);
  }, [sure]);
  const short = price - gold;
  if (short > 0) return <p className="py-2 text-base text-mist">{number.format(price)} gold<span className="block">{number.format(short)} more to go</span></p>;
  return (
    <button type="button" className={`btn w-full ${sure ? "btn-primary" : ""}`} disabled={busy} aria-label={sure ? `Confirm: ${label} for ${price} gold` : `${label} for ${price} gold`}
      onClick={() => { wakeSound(); if (sure) onBuy(); setSure(!sure); }}>
      {busy ? "Saving…" : sure ? "Tap to confirm" : <>{word}<Icon name="gold" className="size-5 text-gold" />{number.format(price)}</>}
    </button>
  );
}
