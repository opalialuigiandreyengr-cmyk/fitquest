"use client";

import { useEffect, useRef } from "react";
import { useGear } from "@/components/session";
import type { OutfitId } from "@/lib/shop";
import { MOVES, type MoveId } from "@/lib/workout";

type P = [number, number];
/**
 * A position for the figure, seen from the side and facing right. Only hips, shoulders, hands and feet are
 * given. Knees and elbows are worked out, so limbs keep their length while it moves.
 */
type Pose = { p: P; s: P; f: P; w: P; f2?: P; w2?: P; bend?: number; /** Rests on one leg, for someone just standing. */ relaxed?: boolean };
type Prop = "chair" | "wall" | "bar" | "weight" | "bag" | "band";
type Figure = { a: Pose; b: Pose; knee?: 1 | -1; knee2?: 1 | -1; elbow?: 1 | -1; elbow2?: 1 | -1; prop?: Prop; secs?: number; front?: boolean; /** How far the hands swing out to the sides on the way. */ sweep?: number };

const STAND: Pose = { p: [60.6, 52.9], s: [59.6, 27.2], f: [60, 92], w: [63, 53] };
const MARCH: Figure = {
  a: { p: [60, 53], s: [61.4, 27.2], f: [60, 92], f2: [76, 74], w: [75, 40], w2: [52, 51] },
  b: { p: [60, 53], s: [61.4, 27.2], f: [76, 74], f2: [60, 92], w: [52, 51], w2: [75, 40] },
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
  stepjack: { a: { p: [60, 54], s: [60, 28], f: [56, 92], f2: [64, 92], w: [50, 52], w2: [70, 52] }, b: { p: [60, 57], s: [60, 31], f: [42, 91], f2: [78, 91], w: [46, 9], w2: [74, 9] }, knee: -1, knee2: 1, elbow: 1, elbow2: -1, front: true, secs: 1.3, sweep: 17 },
  climber: { a: { p: [57, 73], s: [82, 66], f: [22, 89], f2: [62, 87], w: [84, 91] }, b: { p: [57, 73], s: [82, 66], f: [62, 87], f2: [22, 89], w: [84, 91] }, secs: 0.9 },
  chestopen: { a: { ...STAND, w: [66, 51] }, b: { p: [61.4, 53], s: [59, 27.4], f: [60, 92], w: [41, 43] }, secs: 4 },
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
const smooth = (from: number, to: number, x: number) => { const t = Math.min(1, Math.max(0, (x - from) / (to - from))); return t * t * (3 - 2 * t); };

/** Flat colours, as in anime: in shadow, in light, and where the lamp shines most. */
type Ink = [shadow: string, base: string, light: string];
const SKIN: Ink = ["#d1836a", "#f6bf98", "#ffe0c2"];
const SHOE: Ink = ["#9fb2dc", "#f1f6ff", "#ffffff"];
const STEEL: Ink = ["#4d6291", "#9db6e0", "#eef6ff"];
const GOLD: Ink = ["#c46a1d", "#ffb834", "#fff0a8"];
const BAG: Ink = ["#8e2b3c", "#e2574c", "#ff9a7a"];
/** The far arm and leg, which are in the shade. */
const FAR = new Map<Ink, Ink>([
  [SKIN, ["#9a5650", "#c27a66", "#c27a66"]],
  [SHOE, ["#6478a8", "#a9bade", "#a9bade"]],
]);
const LINE = "#070a1e";
/** Training clothes in the colours of the outfit. The second of each pair is the far side, in the shade. */
type Wear = { top: [Ink, Ink]; pants: [Ink, Ink]; trim: [string, string] };
const shaded = (shadow: string, base: string): Ink => [shadow, base, base];
const WEAR: Record<OutfitId | "coat", Wear> = {
  coat: { top: [["#174bb5", "#2f86ff", "#7cc2ff"], shaded("#0f3384", "#1b55c4")], pants: [["#1b2150", "#323b82", "#4f5cb4"], shaded("#12173b", "#1e2458")], trim: ["#8fe3ff", "#2c7fa8"] },
  wanderer: { top: [["#7a1426", "#c8323a", "#f0705c"], shaded("#560e1e", "#8c2230")], pants: [["#4a2c22", "#8a5a3c", "#b98258"], shaded("#33201a", "#5f3d2a")], trim: ["#ffd894", "#a8793c"] },
  wolf: { top: [["#0f4a5a", "#218296", "#5cc0c8"], shaded("#0a3440", "#175a6a")], pants: [["#3a4468", "#6b7aa0", "#a3b2d0"], shaded("#283050", "#4a5678")], trim: ["#eaf4ff", "#8a9ab8"] },
  eclipse: { top: [["#2a1a5c", "#5836a8", "#9a78e8"], shaded("#1c1140", "#3c2478")], pants: [["#14102c", "#2a2150", "#4a3c80"], shaded("#0d0a20", "#1c1638")], trim: ["#c9a4ff", "#6a4aa8"] },
  sun: { top: [["#a8accc", "#f0f2ff", "#ffffff"], shaded("#7d82a8", "#b4b8d4")], pants: [["#a8641a", "#e8a432", "#ffd878"], shaded("#7a4812", "#b07824")], trim: ["#ffd35c", "#a87a20"] },
};
const HAIR: Ink = ["#191a44", "#2f3078", "#6aa8ff"];
const HER_HAIR: Ink = ["#2e0f30", "#5f2356", "#f08cc4"];

/** A slice across a body part: its middle, which way is its front, and how far it reaches to the front and back. */
type Slice = { c: P; n: P; f: number; b: number };

const pick = (list: number[], t: number) => {
  const x = Math.min(list.length - 1, Math.max(0, t * (list.length - 1))), i = Math.min(list.length - 2, Math.floor(x));
  return list[i] + (list[i + 1] - list[i]) * (x - i);
};
function slices(count: number, at: (t: number) => P, front: number[], back: number[]): Slice[] {
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count, a = at(Math.max(0, t - 0.02)), b = at(Math.min(1, t + 0.02)), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return { c: at(t), n: [(b[1] - a[1]) / d, (a[0] - b[0]) / d] as P, f: pick(front, t), b: pick(back, t) };
  });
}
/** Two bones drawn as one limb. The bend is round, so there is no hinge to see. */
const limb = (a: P, k: P, b: P, front: number[], back: number[]) =>
  slices(18, (t) => {
    const u = t * 2, soft = 0.3;
    if (u < 1 - soft) return mix(a, k, u);
    if (u > 1 + soft) return mix(k, b, u - 1);
    const v = (u - 1 + soft) / (2 * soft), from = mix(a, k, 1 - soft), to = mix(k, b, soft);
    return mix(mix(from, k, v), mix(k, to, v), v);
  }, front, back);

/** A point on a slice: 1 is its front edge, 0 the middle and -1 the back edge. */
const on = ({ c, n, f, b }: Slice, x: number): P => { const w = x * (x > 0 ? f : b); return [c[0] + n[0] * w, c[1] + n[1] * w]; };

function curve(path: Path2D, points: P[], closed = false) {
  if (closed) {
    points.forEach((q, i) => {
      if (!i) path.moveTo(...mix(points[points.length - 1], q, 0.5));
      path.quadraticCurveTo(...q, ...mix(q, points[(i + 1) % points.length], 0.5));
    });
    path.closePath();
    return path;
  }
  path.moveTo(...points[0]);
  for (let i = 1; i < points.length - 1; i++) path.quadraticCurveTo(...points[i], ...(i === points.length - 2 ? points[i + 1] : mix(points[i], points[i + 1], 0.5)));
  return path;
}
/** The shape of a body part. `caps` is how round its two ends are. */
function shape(list: Slice[], caps: P = [0.8, 0.8]) {
  const end = (s: Slice, way: number, cap: number): P => { const r = ((s.f + s.b) / 2) * cap * way; return [s.c[0] - s.n[1] * r, s.c[1] + s.n[0] * r]; };
  const last = list[list.length - 1];
  return curve(new Path2D(), [end(list[0], -1, caps[0]), ...list.map((s) => on(s, 1)), end(last, 1, caps[1]), ...list.map((s) => on(s, -1)).reverse()], true);
}
function stroke(pen: CanvasRenderingContext2D, path: Path2D, width: number, color = LINE) {
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.stroke(path);
}
const OUTLINE = 2;
const LAMP: P = [0.52, -0.85];

/** Colours a body part with a hard-edged shadow that wraps around it and follows the lamp as it turns. */
function colour(pen: CanvasRenderingContext2D, path: Path2D, list: Slice[], [shadow, base, light]: Ink, heat = 0) {
  pen.save();
  pen.fillStyle = base;
  pen.fill(path);
  pen.clip(path);
  for (const side of [1, -1]) {
    const lit = (s: Slice) => side * (s.n[0] * LAMP[0] + s.n[1] * LAMP[1]);
    pen.fillStyle = shadow;
    pen.fill(curve(new Path2D(), [...list.map((s) => on(s, side * 1.5)), ...list.map((s) => on(s, side * (1 - 1.15 * Math.max(0, -lit(s))))).reverse()], true));
    pen.fillStyle = light;
    pen.fill(curve(new Path2D(), [...list.map((s) => on(s, side * 0.8)), ...list.map((s) => on(s, side * (0.8 - 0.42 * smooth(0.3, 0.9, lit(s))))).reverse()], true));
  }
  if (heat) {
    // The working muscle warms up inside its own shape.
    const mid = list[Math.floor(list.length * 0.3)], r = (mid.f + mid.b) * 1.25, [x, y] = mid.c;
    const warm = pen.createRadialGradient(x, y, 0, x, y, r);
    warm.addColorStop(0, `rgba(255,96,48,${0.85 * heat})`);
    warm.addColorStop(0.55, `rgba(240,70,60,${0.5 * heat})`);
    warm.addColorStop(1, "rgba(230,60,70,0)");
    pen.fillStyle = warm;
    pen.fillRect(x - r, y - r, r * 2, r * 2);
  }
  pen.restore();
}
/** A crease in the cloth, from one edge inward. */
function crease(pen: CanvasRenderingContext2D, a: Slice, b: Slice, from: number, to: number, color: string) {
  const path = new Path2D(), p = on(a, from), q = on(b, to);
  path.moveTo(...p);
  path.quadraticCurveTo(...mix(on(a, (from + to) / 2), q, 0.35), ...q);
  stroke(pen, path, 0.9, color);
}
/** A rod or plate, for equipment. */
function rod(pen: CanvasRenderingContext2D, a: P, b: P, r: number, color: Ink) {
  const list = slices(4, (t) => mix(a, b, t), [r, r], [r, r]), path = shape(list);
  stroke(pen, path, OUTLINE);
  colour(pen, path, list, color);
}

const fixed = (d: string) => (typeof Path2D === "undefined" ? (null as unknown as Path2D) : new Path2D(d));
const SHOES = {
  upper: fixed("M-2.9-3C-3.9-1-4 .8-3.5 2H7.8C8.3.6 7.2-.5 5.2-1 3.8-1.4 2.8-2.3 2.2-3.5Z"),
  shade: fixed("M-3.8-1.5C-4 .8-3.8 2-3.5 2H7.8L7.9.9C4 1.2-.6.9-2-.4Z"),
  sole: fixed("M-3.9 1.4H8.1C8.7 2.6 8.1 3.4 7.1 3.4H-2.9C-3.9 3.4-4.2 2.4-3.9 1.4Z"),
  mark: fixed("M-.9 1.2 1.5-1.6 2.9-1.1 1.2 1.2Z"),
  laces: fixed("M2.4-2.6 3.8-3M3.4-1.6 4.8-2.1"),
};
const HANDS = {
  fist: fixed("M-3.4-2.2C-1.6-3.3 1.6-3.5 3-2.4 4-1.4 4 1.4 3 2.5 1.6 3.5-1.8 3.1-3.4 2.1Z"),
  fistLines: fixed("M1.3-1.3H3.5M1.5.1H3.7M1.3 1.4H3.4M-1.8-2.6C0-2.9 1.5-2.2 1.2-.9 1-.1-.4-.1-1-.5"),
  open: fixed("M-3.4-2C-1-2.9 1.4-2.9 3.2-2.3L6.4-1.4C7.3-1 7-.1 6.2-.1L6.8.5C7 1.2 6.4 1.6 5.7 1.5 5.4 2.3 4.4 2.4 3.6 2.2 1.6 2.9-1.6 2.6-3.4 1.9Z"),
  openLines: fixed("M3.4-.6 6-.1M3.3.7 5.7 1.4M-.8-2.7C.6-3.9 2.4-4.2 3.2-3.7 3.6-3.2 2.4-2.8 1.8-2.1"),
  flat: fixed("M-3.4-3.8C-1.4-4 .2-2.8 1.8-1.8 3.8-1.2 6.6-.6 6.8.5 6.9 1.3 6.2 1.6 5.4 1.6H-3.4C-4.6.6-4.4-2.6-3.4-3.8Z"),
  flatLines: fixed("M2.6-.6 5.6.5M1.2.1 4.2 1.1"),
};

const LEG = { facing: [5.6, 5.9, 5.5, 4.7, 4.3, 4.5, 4.2, 3.3, 2.5], front: [5.4, 6.4, 6.2, 5.2, 4.7, 4.5, 4, 3.2, 2.4], back: [6.6, 6.5, 5.6, 4.6, 4, 5.3, 5, 3.6, 2.4] };
const LIMB = { front: [3.7, 4.5, 4.2, 3.3, 2.9, 3.4, 3, 2.2, 1.9], back: [3.9, 4.3, 3.8, 3.1, 2.9, 3.3, 2.7, 2.1, 1.8] };

/** Head, neck and hair. Drawn standing and turned a little to the right (or facing us), then tilted. `sway` moves the hair. */
function head(pen: CanvasRenderingContext2D, neck: P, angle: number, front: boolean, sway: number, blink: boolean, trim: string, her: boolean) {
  const k = (n: number, much: number) => (n + sway * much).toFixed(2);
  const fill = (d: string, color: string) => { pen.fillStyle = color; pen.fill(new Path2D(d)); };
  const line = (d: string, width: number, color = LINE) => stroke(pen, new Path2D(d), width, color);
  const ink = her ? HER_HAIR : HAIR;
  const inked = (d: string, color: string) => { const path = new Path2D(d); stroke(pen, path, OUTLINE); pen.fillStyle = color; pen.fill(path); };
  pen.save();
  pen.translate(...neck);
  pen.rotate(angle);
  if (front) {
    inked("M-2.7-5V.5C-2.5 2.4-1.2 3.8 0 4.8 1.2 3.8 2.5 2.4 2.7.5V-5Z", SKIN[1]);
    line("M-3.6.2C-3 2.8-1.4 4.4 0 5.6 1.4 4.4 3 2.8 3.6.2", 1.3, trim);
    fill("M-2.7-3C-1 0 1.6 0 2.7-3.2V-5H-2.7Z", SKIN[0]);
    // Hair behind the face.
    if (her) {
      inked(`M2-20C6-27 ${k(14, 1)}-24 ${k(15, 1.4)}-15 ${k(15.4, 1.8)}-8 ${k(11.6, 2)}-4 ${k(14, 2.4)} 4 ${k(9, 2.2)} 1 ${k(8, 2)}-4 ${k(9.4, 1.6)}-10 9.6-14 7-17 4-17Z`, ink[1]);
      fill(`M6-23C10-24 ${k(13, 1)}-21 ${k(13.4, 1.4)}-16 11.4-19 9-21 6-23Z`, ink[2]);
      line("M2.6-20.4 4.4-17.4", 2.2, GOLD[1]);
    }
    inked(`M-6-16C${k(-9.5, 1)}-13 ${k(-9, 1)}-8 ${k(-7.4, 1)}-4.5-6-5.5-5.5-6.5-5-8H5C5.5-6.5 6-5.5 ${k(7.4, 1)}-4.5 ${k(9, 1)}-8 ${k(9.5, 1)}-13 6-16Z`, ink[0]);
    inked("M-5.8-9.5C-6.9-9.7-7-7-5.6-6.3M5.8-9.5C6.9-9.7 7-7 5.6-6.3", SKIN[1]);
    inked("M-5.8-12C-6-7.5-4.6-4.2-2-2-.8-1.2.8-1.2 2-2 4.6-4.2 6-7.5 5.8-12 5-17-5-17-5.8-12Z", SKIN[1]);
    fill("M5.8-12C6-7.5 4.6-4.2 2-2 1-1.3 0-1.3-.8-1.5 2.8-4 4.2-7.5 4-12Z", SKIN[0]);
    for (const s of [-1, 1]) {
      pen.save();
      pen.scale(s, 1);
      if (blink) line("M1.5-7.8C2.5-7 3.8-7 4.8-8", 1);
      else {
        fill("M1.4-8.7C2.4-9.8 4-9.8 4.9-8.9L4.5-7C3.5-6.3 2.2-6.5 1.7-7.2Z", "#fff");
        fill("M2.2-9.4H4.2V-7.2C3.6-6.5 2.7-6.5 2.2-7.2Z", "#1b7bff");
        fill("M2.7-8.7H3.7V-7.5H2.7Z", LINE);
        line("M1.1-8.7C2.2-10 4.1-10.1 5.2-9", 1.1);
        if (her) line("M5-9.1 6-9.9", 0.8);
      }
      line("M1.3-10.9 4.8-11.4", 0.9, ink[0]);
      pen.restore();
    }
    line("M.2-6.2.7-5.2-.1-5M-1.3-3.5C-.4-3.1.6-3.1 1.4-3.5", 0.7, "#8a4238");
    inked(her
      ? `M-6.2-9C-8-12-8.6-15.4-7-18.2-5-21.4-1.8-22.4.8-22.2 4.6-22 7.6-19.2 8-15.4 8.4-12 7.8-9.6 8-6L${k(7.6, 0.8)} 1.5C6.4-1 5.6-4 6-8 5.9-11 5.6-12.6 4.6-13.6 4.4-12 3.6-11 2.4-10.4 2.6-12 2-13.2 1-14-.2-12.4-1.4-11.2-3-10.2-2.6-11.6-2.8-12.8-3.4-13.6-5-12.6-5.9-11-6-8-5.6-4-6.4-1 ${k(-7.6, 0.8)} 1.5L-8-6Z`
      : `M-6.2-9C${k(-9, 1)}-11 ${k(-9.8, 1.2)}-14 ${k(-9.6, 1.4)}-17-8.4-16.4-7.6-16.8-7-17.8 ${k(-7, 1.5)}-20 ${k(-5.6, 1.6)}-22 ${k(-3.4, 1.7)}-23.2-3.6-21.8-2.8-21-1.6-20.8 ${k(0, 1.7)}-22.6 ${k(2.6, 1.8)}-23.6 ${k(5.2, 1.8)}-23 3.9-22 4-20.9 4.8-20 ${k(7, 1.4)}-20.2 ${k(8.8, 1.4)}-19 ${k(9.6, 1.4)}-17 8.3-17.3 7.7-16.8 7.6-15.8 ${k(9.4, 1)}-14 ${k(8.8, 1)}-11 6.2-9 6.2-11 5.6-12.6 4.6-13.6 4.4-12 3.6-11 2.4-10.4 2.6-12 2-13.2 1-14-.2-12.4-1.4-11.2-3-10.2-2.6-11.6-2.8-12.8-3.4-13.6-5-12.6-5.9-11-6.2-9Z`,
      ink[1]);
    fill("M7.6-15.8C9.4-14 8.8-11 6.2-9 6.2-11 5.6-12.6 4.6-13.6 5-16 4.4-18 3.4-19.6 5.4-19 7-17.5 7.6-15.8Z", ink[0]);
    fill("M-6.8-15.4C-5.4-17.4-3.4-18.2-1.4-18.2L-2.4-16.8-.6-17.2C-3-16-4.8-15-6-13.4L-5.9-15.2Z", ink[2]);
    line("M1-14C.6-16 .6-18 1.4-19.8M-3.4-13.6C-3.6-15-3-16.6-2-17.8", 0.7, ink[0]);
  } else {
    inked("M-3.8 4C-3-.5-3-3-2.8-6L3-4C2.6-2 2.8 1 3.8 4Z", SKIN[1]);
    fill("M-3.8 4C-3-.5-3-3-2.8-6L3-4C2.7-2.6 2.7-1.4 2.9-.2 1-.6-.8-1.4-1.8-2.6Z", SKIN[0]);
    inked("M-4.6-11C-5-7.5-4.2-5.2-2.6-3.4-1.2-1.9 1.1-.9 2.6-.9 4-1 5-2.3 5.3-3.7L5.5-4.8 6.7-5.7C6.8-6.2 6.2-6.8 6-7.4 5.9-8.6 6.2-9.6 6-11.5 5-17-3.5-17-4.6-11Z", SKIN[1]);
    fill("M-4.6-9C-4.7-7-4-5-2.6-3.4-1.2-1.9 1.1-.9 2.6-.9 3.4-1 4-1.4 4.4-2 1.6-2.2-.8-4.2-1.5-7Z", SKIN[0]);
    if (blink) line("M1.9-7.6C2.9-6.9 4-6.9 5-7.6", 1);
    else {
      fill("M1.7-8.7C2.5-9.8 4.2-9.9 5.2-9L5-7C4-6.3 2.6-6.5 2-7.2Z", "#fff");
      fill("M3-9.5H4.9L4.8-7.1C4.3-6.5 3.4-6.5 3-7.1Z", "#1b7bff");
      fill("M3.6-8.8H4.5V-7.5H3.6Z", LINE);
      fill("M3.1-9.2H3.8V-8.4H3.1Z", "#fff");
      line("M1.3-8.5C2.2-10 4.3-10.2 5.4-9.2", 1.2);
      if (her) line("M1.5-8.7.4-9.5", 0.8);
    }
    line("M1.7-11 5.3-10.9", 1, ink[0]);
    line("M3.1-3.3C3.8-3 4.4-3.1 4.9-3.5", 0.8, "#8a4238");
    if (her) {
      // A high ponytail, behind the head.
      inked(`M-3-21C-8-26.5 ${k(-16, 1)}-23 ${k(-16.4, 1.4)}-14.5 ${k(-16.8, 1.8)}-8 ${k(-13.4, 2)}-3.4 ${k(-15.6, 2.6)} 4.6 ${k(-10.8, 2.2)} 1.4 ${k(-9.6, 2)}-3.4 ${k(-10.6, 1.6)}-9 -11-13-9-16-5-16.6Z`, ink[1]);
      fill(`M-7-23C-11-24 ${k(-14.6, 1)}-21 ${k(-14.8, 1.4)}-15.6-12.8-19-10-21-7-23Z`, ink[2]);
    }
    inked(her
      ? "M6.3-11C7.8-13.6 7.4-17 4.6-19.4 1-22.2-4.4-22-7-18.2-8.8-15.4-8.6-11.4-7.6-8.2-6.9-6.4-5.7-5.2-4.6-5L-4.9 1C-3.4-1.8-2.9-5-2.8-8.4-2.7-10-2-11.4-1.6-10-1.5-9-1.6-7.6-.6-8.8.1-10.4.5-12.2 1-11.4 1.4-10.6 1.5-9.6 2.3-10.8 2.8-12 3-13.4 3.9-12.8 4.5-12 4.9-11 5.3-12 5.4-13 5.4-14 5.9-13 6.2-12 6.3-11Z"
      : `M6.3-11C7.6-12.8 7.7-15 6.6-16.8 ${k(8, 0.8)}-17 ${k(9.4, 1)}-16.6 ${k(10.4, 1.1)}-15.6 ${k(10.2, 1.2)}-18.6 ${k(7.8, 1.3)}-20.6 4.8-20.8 ${k(5.4, 1.5)}-21.9 ${k(6.4, 1.6)}-22.6 ${k(7.6, 1.7)}-22.8 ${k(3.6, 1.6)}-24.8 ${k(-1.6, 1.5)}-24-4.2-21 ${k(-5.6, 1.5)}-21.9 ${k(-7.2, 1.7)}-22 ${k(-8.8, 1.9)}-21.4-7.2-20.6-6.8-19.4-7-18.2 ${k(-8.6, 1.4)}-18.4 ${k(-10.2, 1.7)}-17.6 ${k(-11.4, 1.9)}-16.2-9.8-16.2-8.8-15.4-8.4-14.2 ${k(-9.9, 1.3)}-13.4 ${k(-10.9, 1.6)}-12 ${k(-11.2, 1.8)}-10.2-9.8-11.2-8.6-11-7.8-10.2 ${k(-8.6, 1)}-8.6 ${k(-8.8, 1.2)}-7 ${k(-8.2, 1.4)}-5.4-7.4-6.8-6.4-7.2-5.6-7 ${k(-5.9, 0.6)}-5.4 ${k(-5.5, 0.8)}-4 ${k(-4.6, 0.9)}-3-4.6-4.6-4-6-3.4-7.2-2.8-8.4-2.7-10-2-11.4-1.6-10-1.5-9-1.6-7.6-.6-8.8.1-10.4.5-12.2 1-11.4 1.4-10.6 1.5-9.6 2.3-10.8 2.8-12 3-13.4 3.9-12.8 4.5-12 4.9-11 5.3-12 5.4-13 5.4-14 5.9-13 6.2-12 6.3-11Z`,
      ink[1]);
    if (her) line("M-5-21-7.2-17.6", 2.2, GOLD[1]);
    if (!her) fill("M-7-18.2C-6-14.8-4.6-12.6-3.4-7.2-4-6-4.6-4.6-4.6-3-5.5-4-5.9-5.4-5.6-7-6.4-7.2-7.4-6.8-8.2-5.4-8.8-7-8.6-8.6-7.8-10.2-8.6-11-9.8-11.2-11.2-10.2-10.9-12-9.9-13.4-8.4-14.2Z", ink[0]);
    fill("M-4.6-17C-2.6-19.4 1.2-20 4.4-18.6L2.6-18.2 5.4-16.8C3-17.4 1-17.3-.8-16.6L.2-16C-1.6-15.8-3-15-4-13.6Z", ink[2]);
    line(her ? "M.5-12.2C.2-14 .6-15.4 1.4-16.6M-3-9.4C-4.4-11-4.8-13-4.4-15" : "M.5-12.2C.2-14 .6-15.4 1.4-16.6M-4.2-21C-5-20-5.4-19-5.4-17.8M4.8-20.8C3.8-21-.4-21.4-1.6-20", 0.7, ink[0]);
    // Ear, in front of the hair.
    inked("M-3.3-8.2C-3.2-9.8-1-9.8-.9-8-.9-6.6-1.7-5.6-2.5-5.8Z", SKIN[1]);
    line("M-2.4-8C-1.9-8.4-1.7-7.6-2.1-7", 0.7, SKIN[0]);
  }
  pen.restore();
}

/** Which parts glow as the ones doing the work. */
const WORKS = { legs: "thigh", push: "arms chest", pull: "arms chest", hinge: "thigh hips", core: "belly", cardio: "", stretch: "" } as Record<string, string>;
/** How far the far side of the body sits from the near side, because we see the hunter turned a little toward us. */
const TURN = { shoulder: 2.3, hip: 1.5, foot: 2, hand: 1.5 };

/** A canvas can't read the theme by itself. */
const tints = new Map<string, string[]>();
function themed() {
  const page = document.documentElement, theme = page.dataset.theme ?? "";
  if (!tints.has(theme)) tints.set(theme, ["--x112557", "--x173068", "--x0a1434", "--color-glow"].map((name) => getComputedStyle(page).getPropertyValue(name)));
  return theme ? tints.get(theme)! : ["#0c2152", "#12336f", "#071433", "#4cc3ff"];
}

/** A flat poster shape behind the figure, and the training circle on the floor. */
function backdrop(pen: CanvasRenderingContext2D, time: number) {
  const [back, stripe, floor, ring] = themed();
  pen.fillStyle = back;
  pen.beginPath();
  pen.arc(60, 46, 46, 0, 7);
  pen.fill();
  pen.save();
  pen.clip();
  pen.fillStyle = stripe;
  for (let i = -1; i < 6; i++) {
    const x = i * 26 + ((time * 7) % 26);
    pen.beginPath();
    pen.moveTo(x, 94);
    pen.lineTo(x + 40, -6);
    pen.lineTo(x + 49, -6);
    pen.lineTo(x + 9, 94);
    pen.fill();
  }
  pen.restore();
  pen.save();
  pen.translate(60, 94);
  pen.scale(1, 0.13);
  pen.fillStyle = floor;
  pen.beginPath();
  pen.arc(0, 0, 56, 0, 7);
  pen.fill();
  pen.strokeStyle = ring;
  pen.lineWidth = 2.4;
  pen.stroke();
  pen.setLineDash([9, 7]);
  pen.lineDashOffset = -time * 9;
  pen.beginPath();
  pen.arc(0, 0, 45, 0, 7);
  pen.stroke();
  pen.restore();
}

/** Draws one moment of a move in a 120 by 108 space that starts at (0, -8). `when` gives how far along the move is, a little later for parts that follow. */
function paint(pen: CanvasRenderingContext2D, move: MoveId | null, { a, b, knee = 1, knee2 = 1, elbow = -1, elbow2 = -1, front = false, prop, sweep = 0 }: Figure, when: (late: number) => number, time: number, outfit?: OutfitId | null, her = false) {
  const { top: [TOP, farTop], pants: [PANTS, farPants], trim: [TRIM, farTrim] } = WEAR[outfit ?? "coat"];
  const t = when(0), late = when(0.05);
  const sides = front ? 0 : 1;
  const marching = move === "march" || move === "steady";
  const bob = marching || move === "stepjack" ? Math.sin(Math.PI * t) * 1.3 : 0;
  const lift = ([x, y]: P): P => [x, y + bob];
  // Nobody stands perfectly still: the weight drifts between the feet, and the shoulders follow the hips.
  const upright = 1 - smooth(57, 68, a.p[1]), relaxed = !!a.relaxed;
  const drift = (late: number) => (Math.sin(time * 1.15 - late) * 0.55 + Math.sin(time * 0.53 - late) * 0.45) * (relaxed ? 0 : upright);
  const swayed = ([x, y]: P, by: number): P => [x + by, y];
  const p = swayed(lift(mix(a.p, b.p, t)), drift(0));
  const s = swayed(lift(mix(a.s, b.s, when(0.03))), drift(0.7) * 1.3);
  const aside = ([x, y]: P, by: number, up = 0): P => [x + by * sides, y - up * sides];
  // Marching lowers one foot before it lifts the other.
  const f = aside(mix(a.f, b.f, marching ? Math.max(0, t * 2 - 1) : t), -TURN.foot);
  const f2 = aside(mix(a.f2 ?? a.f, b.f2 ?? b.f, marching ? Math.min(1, t * 2) : t), TURN.foot, 1);
  const grip = move === "goblet" || prop === "bag" || prop === "band" ? 0 : prop === "wall" ? 0 : TURN.hand;
  const swing = sweep * Math.sin(Math.PI * late);
  const w = aside(lift(mix(a.w, b.w, late)), -grip);
  const w2 = aside(lift(mix(a.w2 ?? a.w, b.w2 ?? b.w, late)), grip, prop === "wall" ? 2 : 1);
  w[0] -= swing;
  w2[0] += swing;
  const bend = (a.bend ?? 0) + ((b.bend ?? 0) - (a.bend ?? 0)) * t;
  const work = (move && WORKS[MOVES[move].slot]) ?? "";
  const effort = 0.3 + 0.7 * t;
  const breath = Math.sin(time * 2.3) * 0.35;
  pen.lineJoin = pen.lineCap = "round";

  if (move) backdrop(pen, time);
  const low = Math.min(f[0], f2[0], ...(w[1] > 84 ? [w[0]] : []), p[1] > 78 ? p[0] : 999);
  const high = Math.max(f[0], f2[0], ...(w[1] > 84 ? [w[0]] : []), p[1] > 78 ? s[0] : 0);
  pen.fillStyle = "#020617";
  pen.beginPath();
  pen.ellipse((low + high) / 2 + 2, 94.5, (high - low) / 2 + 9, 2.8, 0, 0, 7);
  pen.fill();

  const pole = (x1: number, y1: number, x2: number, y2: number, r: number, color: Ink) => rod(pen, [x1, y1], [x2, y2], r, color);
  const dim: Ink = [STEEL[0], STEEL[0], STEEL[0]];
  if (prop === "chair") {
    pole(31, 76, 31, 92, 1.4, dim);
    pole(28, 46, 28, 92, 1.7, STEEL);
    pole(48, 76, 48, 92, 1.7, STEEL);
    pole(28, 75, 49, 75, 2.6, GOLD);
    pole(28, 47, 28, 60, 2.5, GOLD);
  }
  if (prop === "wall") {
    pen.fillStyle = "#2c4f95";
    pen.fillRect(95, -8, 25, 102);
    pen.fillStyle = "#8fc4ff";
    pen.fillRect(95, -8, 2.5, 102);
    pen.fillStyle = "#1b356d";
    for (let i = 0; i < 7; i++) {
      pen.fillRect(97.5, i * 15 - 2, 23, 1.2);
      pen.fillRect(i % 2 ? 105 : 112, i * 15 - 2, 1.2, i === 6 ? 6 : 15);
    }
    pen.fillStyle = LINE;
    pen.fillRect(94, -8, 1, 102);
  }
  if (prop === "bar") {
    pole(40, -8, 40, 7, 1.3, dim);
    pole(86, -8, 86, 7, 1.3, dim);
    pole(36, 7, 90, 7, 2, STEEL);
  }
  if (prop === "band") pole(114, 18, 114, 92, 2, STEEL);

  const up = Math.atan2(s[0] - p[0], p[1] - s[1]);
  const across = (side: number, wide: number, turned: number): P => (front ? [Math.cos(up) * wide * side, Math.sin(up) * wide * side] : [turned * side, 0]);
  // Marching turns the shoulders one way and the hips the other.
  const twist = marching ? (0.5 - t) * 4 : 0;
  const tipped = ([x, y]: P, by: number): P => [x * Math.cos(by) - y * Math.sin(by), x * Math.sin(by) + y * Math.cos(by)];
  const shoulder = (side: number): P => { const [x, y] = tipped(across(side, relaxed ? 7.1 : 7.8, TURN.shoulder - twist), relaxed ? 0.12 : 0); return [s[0] + x + Math.sin(-up) * 2, s[1] + y + Math.cos(up) * 2]; };
  const hip = (side: number): P => { const [x, y] = tipped(across(side, 3.8, TURN.hip + twist * 0.5), relaxed ? -0.06 : 0); return [p[0] + x, p[1] + y]; };
  const tone = (color: Ink, far: boolean) => (far && !front ? (color === TOP ? farTop : color === PANTS ? farPants : FAR.get(color)!) : color);

  const legOf = (q: P, from: P, side: number) => {
    // From the front, a bent knee points at us, so the leg looks almost straight.
    const bone = front ? Math.min(THIGH, Math.hypot(q[0] - from[0], q[1] - from[1]) * (relaxed && side < 0 && from[0] < p[0] ? 0.516 : 0.501)) : THIGH;
    const first = joint(from, q, bone, side), far = Math.hypot(q[0] - first[0], q[1] - first[1]) || 1;
    const shin: P = [(q[0] - first[0]) / far, (q[1] - first[1]) / far];
    // Standing, the shoe is flat and rolls onto its toes as it lifts. Otherwise it follows the shin.
    const rise = Math.max(0, 90 - q[1]);
    const rolled = Math.asin(Math.min(0.95, rise / 7.8)), free = Math.atan2(-shin[0], shin[1]);
    const loose = front ? 0 : Math.max(smooth(6, 14, rise), 1 - smooth(0.35, 0.65, shin[1]));
    const turn = front ? 0 : rolled + (free - rolled) * loose;
    const drop = Math.max(7.1 * Math.sin(turn), -2.9 * Math.sin(turn)) + 3.4 * Math.max(0, Math.cos(turn));
    const ankle: P = [q[0], Math.min(q[1], q[1] > 78 ? 94 - drop : q[1])];
    return { ankle, turn, list: limb(from, joint(from, ankle, bone, side), ankle, ...(front ? [LEG.facing, LEG.facing] as const : [LEG.front, LEG.back] as const)) };
  };
  const shoe = ({ ankle, turn }: ReturnType<typeof legOf>, way: number, far: boolean) => {
    const [shadow, base] = tone(SHOE, far);
    pen.save();
    pen.translate(...ankle);
    pen.rotate(turn);
    if (front) pen.scale(way * 0.72, 1);
    stroke(pen, SHOES.upper, OUTLINE);
    stroke(pen, SHOES.sole, OUTLINE);
    for (const [path, color] of [[SHOES.upper, base], [SHOES.shade, shadow], [SHOES.mark, tone(TOP, far)[1]], [SHOES.sole, far && !front ? farTrim : TRIM]] as const) {
      pen.fillStyle = color;
      pen.fill(path);
    }
    stroke(pen, SHOES.laces, 0.7, shadow);
    pen.restore();
  };
  const trousers = (list: Slice[], path: Path2D, far: boolean, heat: number) => {
    const ink = tone(PANTS, far);
    colour(pen, path, list, ink, heat);
    const dark = far && !front ? "#0b0f2b" : "#12173f";
    crease(pen, list[9], list[8], -0.95, 0.1, dark);
    crease(pen, list[10], list[11], -0.95, -0.15, dark);
    crease(pen, list[2], list[4], 0.95, 0.15, dark);
    crease(pen, list[15], list[14], 0.95, 0.05, dark);
    // A stripe down the side, and the cuff.
    stroke(pen, curve(new Path2D(), list.slice(3, 17).map((q) => on(q, -0.12))), 1.1, far && !front ? farTrim : TRIM);
    const cuff = list.slice(16), edge = shape(cuff, [0.1, 0.2]);
    pen.fillStyle = dark;
    pen.fill(edge);
  };
  const armOf = (q: P, from: P, side: number) => {
    // From the front, elbows always point away from the body.
    const out = front ? Math.sign(from[0] - s[0]) || 1 : 0, ways = [joint(from, q, ARM, side), joint(from, q, ARM, -side)];
    const e = out && (ways[1][0] - ways[0][0]) * out > 0 ? ways[1] : ways[0], list = limb(from, e, mix(e, q, 0.86), ...(her ? [LIMB.front.map((n) => n * 0.84), LIMB.back.map((n) => n * 0.84)] as const : [LIMB.front, LIMB.back] as const));
    const sleeve = list.slice(0, 7).map((c) => ({ ...c, f: c.f + 0.5, b: c.b + 0.5 }));
    return { q, e, list, sleeve, path: shape(list), cloth: shape(sleeve, [0.9, 0.15]) };
  };
  const flat = (q: P) => q[1] > 86 || prop === "wall";
  const arm = ({ q, e, list, sleeve, path, cloth }: ReturnType<typeof armOf>, far: boolean) => {
    const skin = tone(SKIN, far), blue = tone(TOP, far);
    // Near the shoulder there is no line, so the arm grows out of the body.
    const edges = (of: Slice[], from: number) => { for (const x of [1, -1]) stroke(pen, curve(new Path2D(), of.slice(from).map((c) => on(c, x))), OUTLINE); };
    const kind = flat(q) ? "flat" : prop || marching || move === "climber" ? "fist" : "open";
    // Loose wrists hang a little and trail behind the arm.
    const back = q[0] < e[0] ? -1 : 1, aim = Math.atan2(q[1] - e[1], q[0] - e[0]) + (kind === "open" ? 0.2 * back * (front ? -1 : 1) + (when(0.1) - t) * 0.9 : 0);
    pen.save();
    pen.translate(...q);
    pen.rotate(kind === "flat" ? (prop === "wall" ? -Math.PI / 2 : 0) : aim);
    // Thumbs point forward or up.
    if (kind !== "flat" && q[0] < e[0]) pen.scale(1, -1);
    stroke(pen, HANDS[kind], OUTLINE);
    pen.restore();
    edges(list, 5);
    pen.save();
    pen.translate(...q);
    pen.rotate(kind === "flat" ? (prop === "wall" ? -Math.PI / 2 : 0) : aim);
    if (kind !== "flat" && q[0] < e[0]) pen.scale(1, -1);
    pen.fillStyle = skin[1];
    pen.fill(HANDS[kind]);
    stroke(pen, HANDS[`${kind}Lines`], 0.8, skin[0] === SKIN[0] ? "#a95a4a" : "#7c3f40");
    pen.restore();
    colour(pen, path, list, skin);
    crease(pen, list[10], list[11], 0.9, 0.2, skin[0]);
    // Wrist wrap.
    const wrap = list.slice(15).map((c) => ({ ...c, f: c.f + 0.4, b: c.b + 0.4 })), band = shape(wrap, [0.1, 0.1]);
    stroke(pen, band, 1.2);
    colour(pen, band, wrap, far && !front ? [GOLD[0], GOLD[0], GOLD[0]] : GOLD);
    // Sleeve, with a bright hem.
    edges(sleeve, 2);
    const hem = curve(new Path2D(), [1.05, 0.4, -0.4, -1.05].map((x) => on(sleeve[6], x)));
    stroke(pen, hem, OUTLINE + 0.6);
    colour(pen, cloth, sleeve, blue, work.includes("arms") ? effort : 0);
    crease(pen, sleeve[4], sleeve[3], -0.9, 0, blue[0]);
    stroke(pen, hem, 1.1, far && !front ? farTrim : TRIM);
  };
  const dumbbell = (q: P) => {
    pole(q[0] - 7, q[1], q[0] + 7, q[1], 1.2, STEEL);
    for (const x of [-7, 7]) pole(q[0] + x, q[1] - 2.4, q[0] + x, q[1] + 2.4, 2.4, GOLD);
  };

  const farArm = armOf(w2, shoulder(1), elbow2), nearArm = armOf(w, shoulder(-1), elbow);
  const farLeg = legOf(f2, hip(1), knee2), nearLeg = legOf(f, hip(-1), knee);
  const pair = prop === "weight" && move !== "goblet";

  if (!front) {
    for (const path of [farArm.path, farArm.cloth]) stroke(pen, path, OUTLINE);
    if (pair) dumbbell(w2);
    arm(farArm, true);
    const path = shape(farLeg.list);
    stroke(pen, path, OUTLINE);
    shoe(farLeg, 1, true);
    trousers(farLeg.list, path, true, 0);
  }

  // Body: chest, waist and seat have their own curves. The hunch bends the spine.
  const tail: P = [p[0] + Math.sin(-up) * 3, p[1] + Math.cos(up) * 3];
  // The spine is a soft S: rounded at the shoulders, hollow at the lower back. Resting on one leg it leans into a C.
  const curl = (x: number) => (front ? (relaxed ? 1.5 : 0) * Math.sin(Math.PI * x) : -1.35 * Math.sin(2 * Math.PI * x) * (1 - smooth(1.1, 1.5, Math.abs(up))));
  const body = slices(14, (x) => { const c = mix(s, tail, x), out = curl(x); return [c[0] + Math.cos(up) * out, c[1] + Math.sin(up) * out + bend * 4 * x * (1 - x)]; },
    // A woman's shoulders and waist are a little narrower.
    front ? (her ? [4.2, 7.7, 8.3 + breath, 7.5, 6, 5.5, 6.7, 7.7] : [4.5, 8.6, 9.4 + breath, 8.6, 7.2, 6.4, 6.9, 7.6]) : her ? [3.2, 5.6 + breath, 7 + breath, 6.2, 4.7, 4.3, 5.1, 5.5] : [3.4, 6 + breath, 7.4 + breath, 6.7, 5.4, 4.9, 5.4, 5.6],
    front ? (her ? [4.2, 7.7, 8.3 + breath, 7.5, 6, 5.5, 6.7, 7.7] : [4.5, 8.6, 9.4 + breath, 8.6, 7.2, 6.4, 6.9, 7.6]) : her ? [3.5, 5.1, 5.5, 4.7, 3.7, 3.8, 5.9, 6.7] : [3.8, 5.7, 6.1, 5.3, 4.3, 4.3, 6, 6.7]);
  const torso = shape(body, [0.25, 0.5]);
  // On the back, the head rests on the floor instead of sinking into it.
  const lying = smooth(1.1, 1.5, -up);
  const neck: P = [s[0] + Math.sin(up) * 1.5 + (front ? 0 : 1.1 * upright), s[1] - Math.cos(up) * 1.5 - bend * 0.1 - lying * 3];
  const sway = Math.sin(time * 2.8) * 0.5 + Math.max(-1.4, Math.min(1.4, (when(0.06) - t) * 5));
  const tilt = (up > 0 ? up * 0.74 + bend * 0.03 : up * (1 - lying * 0.14)) + (Math.sin(time * 0.9) * 0.03 + Math.sin(time * 0.37) * 0.04) * (1 - lying) + (when(0.1) - t) * 0.25;
  if (!front) head(pen, neck, tilt, false, sway, time % 3.7 > 3.58, TRIM, her);

  const arms = front ? [farArm, nearArm] : [nearArm];
  for (const { cloth } of arms) stroke(pen, cloth, OUTLINE);
  stroke(pen, torso, OUTLINE);
  // From the front, raised arms go behind the head and lowered ones in front of the body.
  const raised = ({ q }: (typeof arms)[number]) => q[1] < s[1];
  if (front) for (const one of arms.filter(raised)) arm(one, false);
  colour(pen, torso, body, TOP, work.includes("chest") ? effort : 0);
  pen.save();
  pen.clip(torso);
  if (front) {
    stroke(pen, curve(new Path2D(), body.slice(0, 12).map((c) => on(c, 0))), 1, TRIM);
    for (const x of [1, -1]) {
      stroke(pen, curve(new Path2D(), [on(body[4], x * 0.1), on(body[5], x * 0.45), on(body[3], x * 0.9)]), 0.9, TOP[0]);
      pen.fillStyle = TOP[0];
      pen.fill(curve(new Path2D(), [on(body[3], x * 1.2), on(body[6], x * 0.72), on(body[11], x * 0.64), on(body[12], x * 1.4)], true));
    }
  } else {
    // A darker panel along the side, a chest line and folds at the waist.
    pen.fillStyle = TOP[0];
    pen.fill(curve(new Path2D(), [on(body[3], -0.5), on(body[6], 0.12), on(body[13], 0.05), on(body[13], -1.5), on(body[6], -1.4)], true));
    stroke(pen, curve(new Path2D(), [on(body[2], 0), on(body[5], 0.14), on(body[9], 0.12), on(body[13], 0.05)]), 1, TRIM);
    stroke(pen, curve(new Path2D(), [on(body[3], 1), on(body[5], 0.85), on(body[6], 0.35)]), 0.9, TOP[0]);
    crease(pen, body[9], body[8], 1, 0.35, TOP[0]);
    crease(pen, body[11], body[10], 1, 0.45, TOP[0]);
  }
  if (work.includes("belly")) {
    const [x, y] = on(body[8], 0.2), warm = pen.createRadialGradient(x, y, 0, x, y, 11);
    warm.addColorStop(0, `rgba(255,96,48,${0.85 * effort})`);
    warm.addColorStop(1, "rgba(230,60,70,0)");
    pen.fillStyle = warm;
    pen.fillRect(x - 11, y - 11, 22, 22);
  }
  pen.restore();
  if (!front) {
    const collar = curve(new Path2D(), [1.15, 0.4, -0.4, -1.1].map((x) => on(body[0], x)));
    stroke(pen, collar, 3.4);
    stroke(pen, collar, 1.6, TRIM);
  }
  if (front) head(pen, neck, up * 0.7 + (relaxed ? 0.05 : 0) + Math.sin(time * 0.6) * 0.035, true, sway, time % 3.7 > 3.58, TRIM, her);

  // Hips and legs are one shape. The belt sits on top of the shirt.
  const seat = body.slice(10), pelvis = shape(seat, [0.1, 0.7]);
  const legs = front ? [{ leg: farLeg, way: 1 }, { leg: nearLeg, way: -1 }] : [{ leg: nearLeg, way: 1 }];
  const paths = legs.map(({ leg }) => shape(leg.list));
  for (const path of [pelvis, ...paths]) stroke(pen, path, OUTLINE);
  for (const { leg, way } of legs) shoe(leg, way, false);
  colour(pen, pelvis, seat, PANTS);
  const belt = curve(new Path2D(), [1, 0.4, -0.4, -1].map((x) => on(seat[0], x)));
  legs.forEach(({ leg }, i) => trousers(leg.list, paths[i], false, work.includes("thigh") ? effort : 0));
  stroke(pen, belt, 3.8);
  stroke(pen, belt, 2, "#8a4a25");
  const buckle = new Path2D(), [bx, by] = on(seat[0], front ? 0 : 0.62);
  buckle.arc(bx, by, 1.5, 0, 7);
  stroke(pen, buckle, 1.4);
  pen.fillStyle = GOLD[1];
  pen.fill(buckle);

  if (prop === "band") {
    const line = new Path2D();
    line.moveTo(...w);
    line.lineTo(114, 36);
    stroke(pen, line, 3.4);
    stroke(pen, line, 1.8, GOLD[1]);
  }
  if (prop === "bag") {
    const strap = new Path2D();
    strap.arc(w[0], w[1] + 3, 3.5, Math.PI, 0);
    stroke(pen, strap, 3);
    stroke(pen, strap, 1.5, "#ffcf73");
    const list = slices(6, (x) => [w[0], w[1] + 6 + x * 11], [5, 7, 7.5, 7.5, 7], [5, 7, 7.5, 7.5, 7]), path = shape(list, [0.3, 0.3]);
    stroke(pen, path, OUTLINE);
    colour(pen, path, list, BAG);
    const pocket = new Path2D();
    pocket.roundRect(w[0] - 4.5, w[1] + 11, 9, 5.5, 1.5);
    stroke(pen, pocket, 1, BAG[0]);
  }
  if (prop === "weight") dumbbell(w);
  for (const one of arms) if (!front || !raised(one)) arm(one, false);
}

/** Keeps drawing while the canvas is on the screen. `view` is the part of the drawing to show: left, top and width. Returns how to stop. */
function play(canvas: HTMLCanvasElement, [left, top, wide]: number[], tall: number, draw: (pen: CanvasRenderingContext2D, time: number) => void) {
  const pen = canvas.getContext("2d")!;
  const began = performance.now();
  let frame = 0;
  function tick(now: number) {
    const width = Math.round(canvas.clientWidth * Math.min(3, devicePixelRatio || 1)), height = Math.round(width * tall);
    if (width) {
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const unit = width / wide;
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.clearRect(0, 0, width, height);
      pen.setTransform(unit, 0, 0, unit, -left * unit, -top * unit);
      draw(pen, (now - began) / 1000);
    }
    frame = requestAnimationFrame(tick);
  }
  const watch = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry.isIntersecting) frame = requestAnimationFrame(tick);
  });
  watch.observe(canvas);
  return () => {
    watch.disconnect();
    cancelAnimationFrame(frame);
  };
}

const WORKS_ON_THE_WAY_OUT = new Set<MoveId>(["press", "calf", "bridge", "bagrow", "dbrow", "bandrow", "pullup"]);
/**
 * How far along a move is, from 0 to 1. People go down slowly, gather, drive up fast and settle, so strength
 * moves do too. Parts that follow the body are asked for a little late.
 */
function pace(move: MoveId, turn: number): number {
  const slot = MOVES[move].slot;
  if (slot === "cardio" || slot === "stretch" || slot === "core") return Math.min(1, Math.max(0, 0.5 - 0.56 * Math.cos(turn * 2 * Math.PI)));
  const x = ((turn % 1) + 1) % 1;
  const slow = (v: number) => smooth(0, 1, v);
  const drive = (v: number) => { const k = Math.min(1, Math.max(0, v)) - 1; return 1 + 2.1 * k ** 3 + 1.1 * k ** 2; };
  if (WORKS_ON_THE_WAY_OUT.has(move)) return x < 0.42 ? drive(x / 0.32) : 1 - slow((x - 0.42) / 0.46);
  return x < 0.5 ? slow(x / 0.44) : 1 - drive((x - 0.5) / 0.32);
}

/**
 * The hunter showing how a move is done, on a loop, with the working muscles glowing. It moves with Reduce
 * Motion on too, because the movement is the instruction.
 */
export function MoveFigure({ move, at, className = "" }: { move: MoveId; /** Holds one moment, from 0 to 1. */ at?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { outfit, body } = useGear();
  useEffect(() => play(ref.current!, [0, -8, 120], 0.9, (pen, time) => {
    const figure = FIGURES[move], turn = time / (figure.secs ?? 2.7);
    paint(pen, move, figure, (late) => at ?? pace(move, turn - late), time, outfit, body === "woman");
  }), [move, at, outfit, body]);
  return <canvas ref={ref} aria-hidden className={`move-figure aspect-[10/9] ${className}`} />;
}

const FACING: Pose = { p: [61.2, 53.4], s: [59.4, 27.6], f: [51.5, 92.3], f2: [65.2, 91.6], w: [46.6, 54], w2: [74.4, 51.4], relaxed: true };

/** The hunter standing and facing us, breathing. Anything inside is drawn on top, in the same space. */
export function StandingHunter({ className = "", children }: { className?: string; children?: React.ReactNode }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { outfit, body } = useGear();
  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    return play(ref.current!, [34, -2, 52], 100 / 52, (pen, time) => paint(pen, null, { a: FACING, b: FACING, knee: -1, elbow: 1, elbow2: -1, front: true }, () => 0, still ? 0 : time, outfit, body === "woman"));
  }, [outfit, body]);
  return (
    <div aria-hidden className={`relative aspect-[52/100] ${className}`}>
      <canvas ref={ref} className="size-full" />
      <svg viewBox="34 -2 52 100" className="absolute inset-0 size-full">{children}</svg>
    </div>
  );
}
