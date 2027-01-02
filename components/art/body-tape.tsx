"use client";

import type { Part } from "@/lib/measure";
import { StandingHunter } from "./move-figure";

const INK = "#070a1e";
/** Each tape as a band across the body: its middle, half its width, how deep it curves, and its tilt. */
const TAPES: Record<Part, { x: number; y: number; w: number; d: number; tilt?: number }> = {
  chest: { x: 60.4, y: 36, w: 7.4, d: 1.6 },
  waist: { x: 61.2, y: 45, w: 6.8, d: 1.5 },
  hips: { x: 61, y: 55, w: 8.6, d: 1.8 },
  arm: { x: 71, y: 36.6, w: 4.2, d: 1, tilt: -32 },
};

/** The hunter with a tape where the picked part is measured. */
export function BodyTape({ part, className = "" }: { part: Part; className?: string }) {
  return (
    <StandingHunter className={className}>
      {(Object.keys(TAPES) as Part[]).sort((a) => (a === part ? 1 : -1)).map((id) => {
        const { x, y, w, d, tilt = 0 } = TAPES[id];
        const line = `M${x - w} ${y}Q${x} ${y + d * 2} ${x + w} ${y}`;
        return (
          <g key={id} fill="none" strokeLinecap="round" transform={`rotate(${tilt} ${x} ${y})`}>
            {id === part ? (
              <>
                <path d={line} stroke={INK} strokeWidth="4.8" />
                <path d={line} stroke="#ffc348" strokeWidth="3" />
                <path d={line} stroke={INK} strokeWidth="1.4" strokeDasharray=".5 1.5" strokeLinecap="butt" transform="translate(0 .7)" />
                <path d={`M${x + w - 1.4} ${y - 2.5}h3v5.4h-3Z`} fill="#fff3cf" stroke={INK} strokeWidth="1" strokeLinejoin="round" />
              </>
            ) : <path d={line} stroke="#fff" strokeWidth=".8" strokeOpacity=".7" strokeDasharray="1.4 1.8" />}
          </g>
        );
      })}
    </StandingHunter>
  );
}
