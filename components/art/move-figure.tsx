"use client";

import { useEffect, useRef } from "react";
import type { MoveId } from "@/lib/workout";

type P = [number, number];
/**
 * A position for the figure, seen from the side and facing right. Only hips, shoulders, hands and feet are
 * given. Knees and elbows are worked out, so limbs keep their length while it moves.
 */
type Pose = { p: P; s: P; f: P; w: P; f2?: P; w2?: P; bend?: number };
type Prop = "chair" | "wall" | "bar" | "weight" | "bag" | "band";
type Figure = { a: Pose; b: Pose; knee?: 1 | -1; knee2?: 1 | -1; elbow?: 1 | -1; elbow2?: 1 | -1; prop?: Prop; secs?: number; front?: boolean };

const STAND: Pose = { p: [60, 54], s: [60, 28], f: [60, 92], w: [63, 53] };
const MARCH: Figure = {
  a: { p: [60, 54], s: [60, 28], f: [60, 92], f2: [76, 74], w: [75, 40], w2: [52, 51] },
  b: { p: [60, 54], s: [60, 28], f: [76, 74], f2: [60, 92], w: [52, 51], w2: [75, 40] },
  secs: 1.1,
};

const FIGURES: Record<MoveId, Figure> = {
  sitstand: { a: STAND, b: { p: [42, 71], s: [50, 46], f: [60, 92], w: [68, 60] }, prop: "chair" },
  squat: { a: STAND, b: { p: [45, 71], s: [58, 48], f: [60, 92], w: [83, 48] } },
  goblet: { a: { ...STAND, w: [69, 38] }, b: { p: [46, 71], s: [57, 47], f: [60, 92], w: [67, 57] }, prop: "weight" },
  lunge: { a: { ...STAND, f2: [58, 92], w: [65, 50] }, b: { p: [58, 68], s: [58, 42], f: [73, 92], f2: [34, 89], w: [63, 64] } },
  calf: { a: STAND, b: { p: [60, 48], s: [60, 22], f: [60, 86], w: [63, 47] }, secs: 1.6 },
  wallpush: { a: { p: [57, 56], s: [66, 32], f: [47, 92], w: [91, 36] }, b: { p: [63, 58], s: [78, 37], f: [47, 92], w: [91, 42] }, prop: "wall" },
  kneepush: { a: { p: [57, 77], s: [80, 66], f: [25, 84], w: [84, 91] }, b: { p: [57, 82], s: [81, 82], f: [25, 81], w: [84, 91] } },
  pushup: { a: { p: [58, 75], s: [82, 66], f: [22, 89], w: [84, 91] }, b: { p: [57, 84], s: [82, 81], f: [20, 89], w: [84, 91] } },
  press: { a: { ...STAND, w: [68, 29] }, b: { ...STAND, w: [63, 3] }, prop: "weight" },
  bagrow: { a: { p: [45, 58], s: [67, 44], f: [54, 92], w: [69, 69] }, b: { p: [45, 58], s: [67, 44], f: [54, 92], w: [61, 55] }, prop: "bag" },
  dbrow: { a: { p: [45, 58], s: [67, 44], f: [54, 92], w: [69, 69] }, b: { p: [45, 58], s: [67, 44], f: [54, 92], w: [61, 55] }, prop: "weight" },
  bandrow: { a: { ...STAND, w: [85, 34] }, b: { ...STAND, w: [67, 39] }, prop: "band" },
  pullup: { a: { p: [60, 58], s: [60, 32], f: [53, 91], w: [63, 7] }, b: { p: [60, 43], s: [59, 17], f: [50, 74], w: [63, 7] }, prop: "bar" },
  bridge: { a: { p: [56, 87], s: [30, 87], f: [79, 92], w: [54, 91] }, b: { p: [54, 72], s: [30, 86], f: [79, 92], w: [54, 91] }, knee: 1, elbow: 1 },
  rdl: { a: { ...STAND, w: [65, 54] }, b: { p: [45, 58], s: [69, 48], f: [56, 92], w: [69, 74] }, prop: "weight" },
  deadbug: { a: { p: [60, 88], s: [34, 88], f: [80, 68], f2: [80, 68], w: [35, 62], w2: [35, 62] }, b: { p: [60, 88], s: [34, 88], f: [97, 83], f2: [80, 68], w: [35, 62], w2: [10, 80] }, secs: 2.8 },
  birddog: { a: { p: [50, 68], s: [76, 66], f: [31, 89], f2: [31, 89], w: [78, 91], w2: [78, 91] }, b: { p: [50, 68], s: [76, 66], f: [31, 89], f2: [13, 65], w: [78, 91], w2: [101, 60] }, secs: 2.8 },
  plank: { a: { p: [56, 79], s: [80, 71], f: [20, 90], w: [94, 90] }, b: { p: [56, 77], s: [80, 70], f: [20, 90], w: [94, 90] }, secs: 3.4 },
  march: MARCH,
  steady: { ...MARCH, secs: 0.8 },
  stepjack: { a: { p: [60, 54], s: [60, 28], f: [56, 92], f2: [64, 92], w: [50, 52], w2: [70, 52] }, b: { p: [60, 57], s: [60, 31], f: [42, 91], f2: [78, 91], w: [46, 9], w2: [74, 9] }, knee: -1, knee2: 1, elbow: 1, elbow2: -1, front: true, secs: 1.3 },
  climber: { a: { p: [57, 73], s: [82, 66], f: [22, 89], f2: [62, 87], w: [84, 91] }, b: { p: [57, 73], s: [82, 66], f: [62, 87], f2: [22, 89], w: [84, 91] }, secs: 0.9 },
  chestopen: { a: { ...STAND, w: [66, 52] }, b: { p: [60, 54], s: [62, 28], f: [60, 92], w: [41, 43] }, secs: 4 },
  sidereach: { a: { p: [60, 54], s: [60, 28], f: [52, 92], f2: [68, 92], w: [56, 3], w2: [69, 51] }, b: { p: [58, 54], s: [67, 30], f: [52, 92], f2: [68, 92], w: [82, 11], w2: [72, 54] }, knee: -1, elbow: 1, elbow2: -1, front: true, secs: 4 },
  calfstretch: { a: { p: [56, 58], s: [67, 35], f: [70, 92], f2: [34, 91], w: [91, 38] }, b: { p: [60, 60], s: [72, 38], f: [70, 92], f2: [36, 91], w: [91, 40] }, prop: "wall", secs: 4 },
  catcow: { a: { p: [48, 68], s: [74, 67], f: [29, 89], w: [76, 91], bend: -11 }, b: { p: [48, 68], s: [74, 67], f: [29, 89], w: [76, 91], bend: 9 }, secs: 4 },
  child: { a: { p: [34, 75], s: [58, 80], f: [20, 87], w: [83, 89] }, b: { p: [32, 76], s: [57, 83], f: [20, 87], w: [88, 90] }, secs: 4 },
};

const THIGH = 19.2;
const ARM = 13.2;

/** Where the middle joint goes, for two bones of equal length between `a` and `b`. */
function joint(a: P, b: P, bone: number, side: number): P {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const d = Math.hypot(dx, dy) || 1;
  const out = Math.sqrt(Math.max(0, bone ** 2 - (d / 2) ** 2)) * side;
  return [(a[0] + b[0]) / 2 + (dy / d) * out, (a[1] + b[1]) / 2 - (dx / d) * out];
}
const mix = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const line = (...points: P[]) => `M${points.map((q) => q.map((n) => n.toFixed(1)).join(" ")).join("L")}`;

function draw({ a, b, knee = 1, knee2 = 1, elbow = -1, elbow2 = -1, front, prop }: Figure, t: number) {
  const p = mix(a.p, b.p, t);
  const s = mix(a.s, b.s, t);
  const f = mix(a.f, b.f, t);
  const w = mix(a.w, b.w, t);
  const f2 = mix(a.f2 ?? a.f, b.f2 ?? b.f, t);
  const w2 = mix(a.w2 ?? a.w, b.w2 ?? b.w, t);
  const bend = (a.bend ?? 0) + ((b.bend ?? 0) - (a.bend ?? 0)) * t;
  const spine = Math.hypot(s[0] - p[0], s[1] - p[1]) || 1;
  const up: P = [(s[0] - p[0]) / spine, (s[1] - p[1]) / spine];
  const foot = (q: P, dir: number): P => (q[1] > 82 ? [q[0] + 7 * dir, 93] : [q[0] + 5 * dir, q[1] + 4]);
  const leg = (q: P, side: number, dir: number) => line(p, joint(p, q, THIGH, side), q, foot(q, dir));
  const arm = (q: P, side: number) => line(s, joint(s, q, ARM, side), q);
  return {
    far: leg(f2, knee2, 1) + arm(w2, elbow2),
    near: leg(f, knee, front ? -1 : 1) + arm(w, elbow),
    torso: `M${p[0].toFixed(1)} ${p[1].toFixed(1)}Q${((p[0] + s[0]) / 2).toFixed(1)} ${((p[1] + s[1]) / 2 + bend).toFixed(1)} ${s[0].toFixed(1)} ${s[1].toFixed(1)}`,
    head: [s[0] + up[0] * 11, s[1] + up[1] * 11 - bend * 0.4] as P,
    hand: w,
    band: prop === "band" ? line(w, [114, 36]) : "",
  };
}

/** A small hunter that shows how a move is done. Still with Reduce Motion on, showing start and end. */
export function MoveFigure({ move, className = "" }: { move: MoveId; className?: string }) {
  const svg = useRef<SVGSVGElement>(null);
  const figure = FIGURES[move];
  const start = draw(figure, 0);
  const end = draw(figure, 1);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = svg.current!;
    const part = (name: string) => root.querySelectorAll<SVGElement>(`[data-part="${name}"]`);
    const parts = { far: part("far"), near: part("near"), torso: part("torso"), head: part("head"), hand: part("hand"), band: part("band") };
    const began = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const turn = ((now - began) / 1000 / (figure.secs ?? 2.2)) % 1;
      // Eases in and out, with a short pause at each end.
      const t = Math.min(1, Math.max(0, 0.5 - 0.58 * Math.cos(turn * 2 * Math.PI)));
      const d = draw(figure, t);
      for (const name of ["far", "near", "torso", "band"] as const) parts[name].forEach((el) => el.setAttribute("d", d[name]));
      for (const name of ["head", "hand"] as const) parts[name].forEach((el) => el.setAttribute("transform", `translate(${d[name][0].toFixed(1)} ${d[name][1].toFixed(1)})`));
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [figure]);

  const { prop } = figure;
  return (
    <svg ref={svg} viewBox="0 -8 120 108" aria-hidden className={`move-figure ${className}`} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="60" cy="94" rx="54" ry="5" fill="#4cc3ff" fillOpacity=".12" />
      <path d="M4 94H116" stroke="#2c5582" />
      {prop === "chair" && <path d="M28 92V74H50V92M28 74V46" stroke="#5d83ab" strokeWidth="3" />}
      {prop === "wall" && <path d="M95 94V0M95 12l8-8M95 30l8-8M95 48l8-8M95 66l8-8M95 84l8-8" stroke="#5d83ab" strokeWidth="2.5" />}
      {prop === "bar" && <path d="M36 7H90" stroke="#9fcdf0" strokeWidth="4" />}
      {prop === "band" && <><path d="M114 20V94" stroke="#5d83ab" strokeWidth="3" /><path data-part="band" d={start.band} stroke="#ffcb5c" strokeWidth="2.5" /></>}
      <g className="move-ghost" stroke="#4cc3ff" strokeOpacity=".22" strokeWidth="5"><path d={end.near} /><path d={end.torso} /></g>
      <path data-part="far" d={start.far} stroke="#2a5279" strokeWidth="5.5" />
      <path data-part="torso" d={start.torso} stroke="#0d4a86" strokeWidth="12" />
      <path data-part="torso" d={start.torso} stroke="#4cc3ff" strokeWidth="7" />
      <path data-part="near" d={start.near} stroke="#b5e6ff" strokeWidth="5.5" />
      <g data-part="head" transform={`translate(${start.head[0]} ${start.head[1]})`}><circle r="7" fill="#0d2b4d" stroke="#b5e6ff" strokeWidth="2.5" /><path d="M1-1H6" stroke="#4cc3ff" strokeWidth="2" /></g>
      {prop === "weight" && <g data-part="hand" transform={`translate(${start.hand[0]} ${start.hand[1]})`}><path d="M-7 0H7" stroke="#ffcb5c" strokeWidth="3" /><path d="M-7-4V4M7-4V4" stroke="#ffcb5c" strokeWidth="5" /></g>}
      {prop === "bag" && <g data-part="hand" transform={`translate(${start.hand[0]} ${start.hand[1]})`}><path d="M-7 3H7L9 17H-9ZM-4 3C-4-3 4-3 4 3" fill="#8a5f16" stroke="#ffcb5c" strokeWidth="2" /></g>}
    </svg>
  );
}
