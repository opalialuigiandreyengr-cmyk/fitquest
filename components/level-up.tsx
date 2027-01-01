"use client";

import { useEffect, useRef } from "react";
import { rankFor } from "@/lib/game";
import { RankCrest } from "./art/rank-crest";

export function LevelUp({ level, onClose }: { level: number; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);
  const rank = rankFor(level);
  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="level-up" className="level-up">
      <div className="panel panel-lit p-8 text-center">
        <h2 id="level-up" className="font-display text-2xl font-semibold text-glow">Level up!</h2>
        <div className="relative my-2 grid place-items-center">
          <svg viewBox="0 0 300 220" aria-hidden className="w-full">
            <defs><radialGradient id="burst"><stop offset=".25" stopColor="#4cc3ff" stopOpacity=".55" /><stop offset="1" stopColor="#4cc3ff" stopOpacity="0" /></radialGradient></defs>
            <g className="spin-slow">
              {Array.from({ length: 16 }, (_, i) => (
                <path key={i} d={i % 2 ? "M150 110 145 14H155Z" : "M150 110 140 2H160Z"} transform={`rotate(${i * 22.5} 150 110)`} fill="url(#burst)" />
              ))}
            </g>
            <path d="M150 28 218 62V134L150 196 82 134V62Z" fill="#071325" stroke="#4cc3ff" strokeWidth="3" />
            <path d="M150 38 209 68V130L150 184 91 130V68Z" fill="none" stroke="#4cc3ff" strokeOpacity=".4" />
            <path d="M136 22 150 8 164 22 150 17ZM136 33 150 19 164 33 150 28Z" fill="#effaff" />
          </svg>
          <p className="absolute font-display text-7xl leading-none font-bold tabular-nums">{level}</p>
        </div>
        {rank !== rankFor(level - 1) && <RankCrest rank={rank} className="mx-auto mb-3 w-32" />}
        <p>
          {rank !== rankFor(level - 1)
            ? `You are now a Rank ${rank} hunter.`
            : "You kept your word today. Your hero is stronger for it."}
        </p>
        <button className="btn btn-primary mt-6 w-full" onClick={() => ref.current?.close()}>Keep going</button>
      </div>
    </dialog>
  );
}
