import { xpToNext, type Progress } from "@/lib/game";
import { Icon } from "./icons";

export function XpMeter({ progress }: { progress: Progress }) {
  const needed = xpToNext(progress.level);
  return (
    <div>
      <div className="mb-1.5 flex justify-between gap-4 text-base">
        <span>{progress.xp} / {needed} XP</span>
        <span className="flex items-center gap-1.5 text-gold"><Icon name="gold" className="size-5" />{progress.gold} gold</span>
      </div>
      <div role="progressbar" aria-label="XP to next level" aria-valuemin={0} aria-valuemax={needed} aria-valuenow={progress.xp} className="xp-bar">
        <div style={{ width: `${(progress.xp / needed) * 100}%` }} />
      </div>
    </div>
  );
}
