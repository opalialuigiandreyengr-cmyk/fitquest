"use client";

import { useEffect, useRef } from "react";
import { MOVES, type MoveId } from "@/lib/workout";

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

/** Flat colours, as in anime: in shadow, in light, and where the lamp shines most. */
type Ink = [shadow: string, base: string, light: string];
const SKIN: Ink = ["#c9785f", "#f7bd94", "#ffe3c4"];
const TOP: Ink = ["#1746a8", "#2f86ff", "#8fd0ff"];
const PANTS: Ink = ["#20265c", "#3f4aa0", "#7683e0"];
const BOOT: Ink = ["#8fa3cf", "#eaf2ff", "#ffffff"];
const STEEL: Ink = ["#4d6291", "#9db6e0", "#eef6ff"];
const GOLD: Ink = ["#c46a1d", "#ffb834", "#fff0a8"];
const BAG: Ink = ["#8e2b3c", "#e2574c", "#ff9a7a"];
/** The far arm and leg, which are in the shade. */
const shaded = ([shadow]: Ink): Ink => [shadow, shadow, shadow];
const LINE = "#070a1e";

/** Half widths along a body part, in front of its bone and behind it. */
type Shape = { front: number[]; back: number[] };
const SHAPES = {
  thigh: { front: [5.2, 6.2, 5.6, 4.2, 3.7], back: [5.6, 5.4, 4.6, 3.6, 3.3] },
  calf: { front: [3.7, 3.4, 2.9, 2.4, 2.1], back: [3.3, 4.7, 4.2, 2.6, 2.2] },
  upper: { front: [3.9, 4, 3.7, 3, 2.6], back: [3.9, 3.7, 3.3, 2.8, 2.5] },
  lower: { front: [2.6, 3.1, 2.7, 2.1, 1.7], back: [2.5, 2.8, 2.4, 2, 1.7] },
  side: { front: [3.6, 7.2, 5.6, 4.6, 5], back: [4.2, 6.2, 4.8, 4.8, 6.4] },
  facing: { front: [8, 9.6, 7.4, 6.4, 7.6], back: [8, 9.6, 7.4, 6.4, 7.6] },
} satisfies Record<string, Shape>;

type Part = { path: Path2D; fill: string | CanvasGradient };

/** A smooth shape along a curved bone, with a hard edge between light and shadow. */
function part(pen: CanvasRenderingContext2D, a: P, b: P, shape: Shape, [shadow, base, light]: Ink, bend: P = [0, 0]): Part {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const d: P = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
  const n: P = [d[1], -d[0]];
  const last = shape.front.length - 1;
  const at = (i: number, wide: number): P => {
    const t = i / last;
    const c = 4 * t * (1 - t);
    return [a[0] + d[0] * length * t + bend[0] * c + n[0] * wide, a[1] + d[1] * length * t + bend[1] * c + n[1] * wide];
  };
  const ring: P[] = [];
  shape.front.forEach((w, i) => ring.push(at(i, w)));
  const end = (shape.front[last] + shape.back[last]) / 2;
  ring.push([b[0] + d[0] * end, b[1] + d[1] * end]);
  for (let i = last; i >= 0; i--) ring.push(at(i, -shape.back[i]));
  const start = (shape.front[0] + shape.back[0]) / 2;
  ring.push([a[0] - d[0] * start, a[1] - d[1] * start]);

  const path = new Path2D();
  ring.forEach((q, i) => {
    const half = mix(q, ring[(i + 1) % ring.length], 0.5);
    if (!i) path.moveTo(...mix(ring[ring.length - 1], q, 0.5));
    path.quadraticCurveTo(q[0], q[1], half[0], half[1]);
  });
  path.closePath();
  // The lamp is up in front. Turning a limb toward it moves the shadow's edge smoothly.
  const wide = Math.max(...shape.front, ...shape.back);
  const c: P = [(a[0] + b[0]) / 2 + bend[0] * 0.7, (a[1] + b[1]) / 2 + bend[1] * 0.7];
  const facing = n[0] * 0.62 - n[1] * 0.78;
  const way = facing < 0 ? -1 : 1;
  const fill = pen.createLinearGradient(c[0] - n[0] * wide * way, c[1] - n[1] * wide * way, c[0] + n[0] * wide * way, c[1] + n[1] * wide * way);
  const edge = 0.12 + 0.26 * Math.abs(facing);
  const shine = 1.08 - 0.3 * Math.abs(facing);
  fill.addColorStop(0, shadow);
  fill.addColorStop(edge, shadow);
  fill.addColorStop(edge + 0.02, base);
  if (shine < 0.97) {
    fill.addColorStop(shine, base);
    fill.addColorStop(shine + 0.02, light);
  } else fill.addColorStop(1, base);
  return { path, fill };
}

/** Inks the outline of all the parts together, then colours them, so joints have no lines. */
function ink(pen: CanvasRenderingContext2D, ...parts: Part[]) {
  pen.strokeStyle = LINE;
  pen.lineWidth = 2;
  for (const { path } of parts) pen.stroke(path);
  for (const { path, fill } of parts) {
    pen.fillStyle = fill;
    pen.fill(path);
  }
}
const round = ([x, y]: P, r: number, fill: string): Part => {
  const path = new Path2D();
  path.arc(x, y, r, 0, 7);
  return { path, fill };
};

function glow(pen: CanvasRenderingContext2D, [x, y]: P, r: number, rgb: string, strength: number) {
  const paint = pen.createRadialGradient(x, y, 0, x, y, r);
  paint.addColorStop(0, `rgba(${rgb},${strength})`);
  paint.addColorStop(1, `rgba(${rgb},0)`);
  pen.fillStyle = paint;
  pen.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Head, neck and spiky hair. Drawn standing and facing right (or facing us), then turned. `sway` moves the hair. */
function head(pen: CanvasRenderingContext2D, neck: P, angle: number, front: boolean, sway: number) {
  const shape = (d: string, fill: string): Part => ({ path: new Path2D(d), fill });
  const k = (n: number, much: number) => (n + sway * much).toFixed(2);
  pen.save();
  pen.translate(...neck);
  pen.rotate(angle);
  ink(pen, shape("M-2.6 3V-6H2.6V3Z", SKIN[0]));
  if (front) {
    ink(pen, shape("M-5.8-12C-5.8-5.5-2.5-2 0-2S5.8-5.5 5.8-12C5.8-18-5.8-18-5.8-12Z", SKIN[1]));
    pen.fillStyle = "#fff";
    pen.fill(new Path2D("M-4.6-9.6-1-8.9V-7.3L-3.6-7.4ZM4.6-9.6 1-8.9V-7.3L3.6-7.4Z"));
    pen.fillStyle = "#1b7bff";
    pen.fill(new Path2D("M-3.3-9.4H-1.7V-7.3H-3.3ZM3.3-9.4H1.7V-7.3H3.3Z"));
    pen.strokeStyle = LINE;
    pen.lineWidth = 0.9;
    pen.stroke(new Path2D("M-5-10.4-1-9.3M5-10.4 1-9.3M-1-4.4H1.2"));
    ink(pen, shape(`M-6.5-8 ${k(-10, 1)}-9.5-7.5-12 ${k(-11, 1.3)}-16-6.5-16.5 ${k(-7, 1.5)}-22-2-18.8 ${k(1, 1.6)}-24 3-18.8 ${k(8, 1.5)}-21.5 6.8-16 ${k(11, 1.3)}-15 7.5-11.8 ${k(9.5, 1)}-9 6.5-8 5.8-11.5 4-13.2 3-10.8 1.4-13.4-.4-10.2-2-13.4-3.8-11-4.8-13.2Z`, "#2b2a5e"));
    pen.fillStyle = "#5fb8ff";
    pen.fill(new Path2D("M-6-15.5-3-17.2 0-16 3-17.3 6-15.3 3-15.6 0-14.4-3-15.6Z"));
  } else {
    ink(pen, shape("M-4.5-10C-4.5-4-1-2 2.4-1.8 4.2-1.8 5-3 5-4.8L6.6-6.4 5.7-8.5C5.8-10 5.6-12 5-14-1-18-5-16-4.5-10Z", SKIN[1]));
    pen.fillStyle = SKIN[0];
    pen.fill(new Path2D("M-4-8C-3-4-1-2.2 2-1.9L0-5Z"));
    pen.fillStyle = "#fff";
    pen.fill(new Path2D("M1.8-9.3 5.2-9.7 5-7.3 2.8-7.2Z"));
    pen.fillStyle = "#1b7bff";
    pen.fill(new Path2D("M3.4-9.5H5.1L5-7.2H3.5Z"));
    pen.strokeStyle = LINE;
    pen.lineWidth = 0.9;
    pen.stroke(new Path2D("M1.4-9.6 5.5-10.2M3.4-3.9H5"));
    ink(pen, shape(`M-1.5-3.5 ${k(-5.5, 0.8)}-2-4.6-5 ${k(-10.5, 1.2)}-4.8-6.8-8.2 ${k(-12.5, 1.6)}-10-7-12.4 ${k(-11.5, 1.8)}-17-5-16.4 ${k(-6, 2)}-22.5-.8-18.8 ${k(1.5, 1.8)}-23.5 3.4-18 ${k(8.5, 1.4)}-19.5 6.4-15 ${k(8.8, 1)}-12.5 5.8-11.6 3.8-13.6 3-10.4 1-12.6.4-9 -1-10.5-1.2-7Z`, "#2b2a5e"));
    pen.fillStyle = "#5fb8ff";
    pen.fill(new Path2D("M-5.5-14.5-2.5-16.6 1-15.6 4.5-16.5 5-15 1-14-2.5-15Z"));
  }
  pen.restore();
}

/** Which parts glow as the ones doing the work. */
const WORKS = { legs: "thigh", push: "arms chest", pull: "arms chest", hinge: "thigh hips", core: "belly", cardio: "", stretch: "" } as Record<string, string>;

/** Draws one moment of a move in a 120 by 108 space that starts at (0, -8). */
function paint(pen: CanvasRenderingContext2D, move: MoveId, { a, b, knee = 1, knee2 = 1, elbow = -1, elbow2 = -1, front = false, prop }: Figure, t: number, time: number) {
  const p = mix(a.p, b.p, t);
  const s = mix(a.s, b.s, t);
  const f = mix(a.f, b.f, t);
  const w = mix(a.w, b.w, t);
  const f2 = mix(a.f2 ?? a.f, b.f2 ?? b.f, t);
  const w2 = mix(a.w2 ?? a.w, b.w2 ?? b.w, t);
  const bend = (a.bend ?? 0) + ((b.bend ?? 0) - (a.bend ?? 0)) * t;
  const work = WORKS[MOVES[move].slot] ?? "";
  const effort = 0.35 + 0.65 * t;

  // A flat poster shape behind the figure, and the training circle on the floor.
  pen.fillStyle = "#0f2a63";
  pen.beginPath();
  pen.arc(60, 46, 46, 0, 7);
  pen.fill();
  pen.save();
  pen.clip();
  pen.fillStyle = "#17408f";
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
  pen.fillStyle = "#071433";
  pen.beginPath();
  pen.arc(0, 0, 56, 0, 7);
  pen.fill();
  pen.strokeStyle = "#4cc3ff";
  pen.lineWidth = 2.4;
  pen.stroke();
  pen.setLineDash([9, 7]);
  pen.lineDashOffset = -time * 9;
  pen.beginPath();
  pen.arc(0, 0, 45, 0, 7);
  pen.stroke();
  pen.restore();
  const low = Math.min(f[0], f2[0], ...(w[1] > 84 ? [w[0]] : []), p[1] > 78 ? p[0] : 999);
  const high = Math.max(f[0], f2[0], ...(w[1] > 84 ? [w[0]] : []), p[1] > 78 ? s[0] : 0);
  pen.fillStyle = "#020617";
  pen.beginPath();
  pen.ellipse((low + high) / 2 + 2, 94.5, (high - low) / 2 + 9, 2.8, 0, 0, 7);
  pen.fill();

  const rod = (x1: number, y1: number, x2: number, y2: number, r: number, color: Ink) =>
    part(pen, [x1, y1], [x2, y2], { front: [r, r], back: [r, r] }, color);
  if (prop === "chair") {
    ink(pen, rod(31, 76, 31, 92, 1.4, shaded(STEEL)), rod(28, 46, 28, 92, 1.7, STEEL), rod(48, 76, 48, 92, 1.7, STEEL));
    ink(pen, rod(28, 75, 49, 75, 2.6, GOLD), rod(28, 47, 28, 60, 2.5, GOLD));
  }
  if (prop === "wall") {
    pen.fillStyle = "#2c4f95";
    pen.fillRect(95, -8, 25, 102);
    pen.fillStyle = "#8fc4ff";
    pen.fillRect(95, -8, 2.5, 102);
    pen.fillStyle = "#1b356d";
    for (let i = 0; i < 7; i++) {
      pen.fillRect(97.5, i * 15 - 2, 23, 1.2);
      pen.fillRect(i % 2 ? 105 : 112, i * 15 - 2, 1.2, 15);
    }
    pen.fillStyle = LINE;
    pen.fillRect(94, -8, 1, 102);
  }
  if (prop === "bar") ink(pen, rod(40, -8, 40, 7, 1.3, shaded(STEEL)), rod(86, -8, 86, 7, 1.3, shaded(STEEL)), rod(36, 7, 90, 7, 2, STEEL));
  if (prop === "band") ink(pen, rod(114, 18, 114, 92, 2, STEEL));

  const up = Math.atan2(s[0] - p[0], p[1] - s[1]);
  const apart = front ? 1 : 0;
  const shoulder = (side: number): P => [s[0] + Math.cos(up) * 8 * side * apart, s[1] + Math.sin(up) * 8 * side * apart + 1];
  const hip = (side: number): P => [p[0] + Math.cos(up) * 3.8 * side * apart, p[1] + Math.sin(up) * 3.8 * side * apart];
  const tone = (color: Ink, far: boolean) => (far && !front ? shaded(color) : color);

  /** Warms up a part that is working. */
  const hot = (from: P, to: P, on: boolean, r = 9) => {
    if (!on) return;
    pen.globalCompositeOperation = "lighter";
    for (const k of [0.25, 0.5, 0.75]) glow(pen, mix(from, to, k), r, "255,70,30", 0.34 * effort);
    pen.globalCompositeOperation = "source-over";
  };
  const leg = (q: P, from: P, side: number, dir: number, far: boolean) => {
    const k = joint(from, q, THIGH, side);
    // Shoes point forward on the floor, and follow the shin in the air.
    const toe: P = q[1] > 82 ? [q[0] + 6.5 * dir, Math.max(q[1] + 0.5, 91.3)] : [q[0] + 5.5 * dir, q[1] + 3.5];
    ink(pen, part(pen, k, q, SHAPES.calf, tone(PANTS, far)), part(pen, from, k, SHAPES.thigh, tone(PANTS, far)));
    hot(from, k, work.includes("thigh"));
    ink(pen, part(pen, [q[0] - 0.8 * dir, q[1] + 0.3], toe, dir > 0 ? { front: [2.8, 2.5, 1.9], back: [2.6, 2.2, 1.9] } : { front: [2.6, 2.2, 1.9], back: [2.8, 2.5, 1.9] }, tone(BOOT, far)));
  };
  const arm = (q: P, from: P, side: number, far: boolean) => {
    const e = joint(from, q, ARM, side);
    const skin = tone(SKIN, far);
    ink(pen, round(q, 2.8, skin[1]), part(pen, e, q, SHAPES.lower, skin), part(pen, from, e, SHAPES.upper, skin));
    hot(from, e, work.includes("arms"), 7);
    ink(pen, part(pen, mix(e, q, 0.68), mix(e, q, 0.84), { front: [2.3, 2.3], back: [2.3, 2.3] }, tone(GOLD, far)));
  };

  arm(w2, shoulder(1), elbow2, true);
  leg(f2, hip(1), knee2, 1, true);
  const hunch: P = [0, bend];
  const neck: P = [s[0] + Math.sin(up) * 2, s[1] - Math.cos(up) * 2];
  const sway = Math.sin(time * 3.2) * 0.9;
  if (front) leg(f, hip(-1), knee, -1, false);
  else head(pen, [neck[0], neck[1] - bend * 0.25], up > 0 ? up * 0.82 + bend * 0.03 : up, false, sway);
  ink(pen, part(pen, s, p, front ? SHAPES.facing : SHAPES.side, TOP, hunch));
  hot(s, mix(s, p, 0.6), work.includes("chest"), 10);
  hot(mix(s, p, 0.45), p, work.includes("belly"), 10);
  hot(mix(s, p, 0.9), p, work.includes("hips"), 10);
  // A stripe along the vest.
  pen.strokeStyle = "#dff5ff";
  pen.lineWidth = 1.3;
  pen.beginPath();
  const top = mix(s, p, 0.12);
  const hem = mix(s, p, 0.86);
  pen.moveTo(...top);
  pen.quadraticCurveTo((top[0] + hem[0]) / 2, (top[1] + hem[1]) / 2 + bend * 1.6, ...hem);
  pen.stroke();
  if (front) head(pen, neck, up, true, sway);
  else leg(f, hip(-1), knee, 1, false);

  if (prop === "band") {
    for (const [width, color] of [[3.4, LINE], [1.8, "#ffb834"]] as const) {
      pen.strokeStyle = color;
      pen.lineWidth = width;
      pen.beginPath();
      pen.moveTo(...w);
      pen.lineTo(114, 36);
      pen.stroke();
    }
  }
  if (prop === "bag") {
    pen.strokeStyle = "#ffcf73";
    pen.lineWidth = 1.5;
    pen.beginPath();
    pen.arc(w[0], w[1] + 3, 3.5, Math.PI, 0);
    pen.stroke();
    ink(pen, part(pen, [w[0], w[1] + 7], [w[0], w[1] + 15], { front: [6, 7.5, 7], back: [6, 7.5, 7] }, BAG));
  }
  if (prop === "weight") ink(pen, rod(w[0] - 6, w[1], w[0] + 6, w[1], 1.3, STEEL));
  arm(w, shoulder(-1), elbow, false);
  if (prop === "weight") for (const x of [-7, 7]) ink(pen, part(pen, [w[0] + x, w[1] - 2.2], [w[0] + x, w[1] + 2.2], { front: [2.6, 2.6], back: [2.6, 2.6] }, GOLD));
}

/**
 * The hunter showing how a move is done, on a loop, with the working muscles glowing. It moves with Reduce
 * Motion on too, because the movement is the instruction.
 */
export function MoveFigure({ move, at, className = "" }: { move: MoveId; /** Holds one moment, from 0 to 1. */ at?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const pen = canvas.getContext("2d")!;
    const figure = FIGURES[move];
    const began = performance.now();
    let frame = 0;
    function tick(now: number) {
      const scale = Math.min(3, devicePixelRatio || 1);
      const width = Math.round(canvas.clientWidth * scale);
      if (width) {
        if (canvas.width !== width) {
          canvas.width = width;
          canvas.height = Math.round(width * 0.9);
        }
        const unit = width / 120;
        pen.setTransform(1, 0, 0, 1, 0, 0);
        pen.clearRect(0, 0, canvas.width, canvas.height);
        pen.setTransform(unit, 0, 0, unit, 0, 8 * unit);
        const time = (now - began) / 1000;
        // Eases in and out, with a short pause at each end.
        const t = at ?? Math.min(1, Math.max(0, 0.5 - 0.58 * Math.cos(((time / (figure.secs ?? 2.2)) % 1) * 2 * Math.PI)));
        paint(pen, move, figure, t, time);
      }
      frame = requestAnimationFrame(tick);
    }
    // Rests while it is off the screen.
    const watch = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) frame = requestAnimationFrame(tick);
    });
    watch.observe(canvas);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [move, at]);

  return <canvas ref={ref} aria-hidden className={`move-figure aspect-[10/9] ${className}`} />;
}
