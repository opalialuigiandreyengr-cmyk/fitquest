"use client";

import { clock, kindOf, speedText, type Activity } from "@/lib/activity";
import { MAP_SOURCE, mapStyle } from "@/lib/map-style";
import { boundsOf, loadMaps } from "@/lib/street-map";

/** The picture for sharing a walk, run or ride. Everything is drawn on the phone. */
export const PICTURE = { width: 1080, height: 1350 };
const W = PICTURE.width, TOP = 880, INK = "#070a1e", PATIENCE = 12_000;

type Parts = (readonly number[])[][];
type Place = (p: readonly number[]) => [number, number];
export type PictureInput = {
  act: Activity;
  /** The route, in one or more pieces. Empty leaves it out. */
  parts: Parts;
  /** Whether the first and the last place may be marked. */
  ends: boolean;
  streets: boolean;
  hero: { src: string; sky: string; ray: string; line: string };
};

const shape = (c: CanvasRenderingContext2D, d: string, fill?: string, stroke?: string, width = 4) => {
  const path = new Path2D(d);
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(path); }
  if (fill) { c.fillStyle = fill; c.fill(path); }
};

/** The streets around the route as a picture, and where places are on it. Null when they can't be had. */
async function streetsFor(parts: Parts): Promise<{ picture: HTMLCanvasElement; place: Place } | null> {
  if (!navigator.onLine) return null;
  const box = document.createElement("div");
  // Off the screen, but laid out, because the map measures its box.
  box.style.cssText = `position:fixed;left:-9999px;top:0;width:${W / 2}px;height:${TOP / 2}px`;
  document.body.append(box);
  let map: import("maplibre-gl").Map | undefined, timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const maps = await loadMaps();
    map = new maps.Map({
      container: box, style: mapStyle, bounds: boundsOf(parts.flat()), fitBoundsOptions: { padding: { top: 45, bottom: 60, left: 45, right: 45 }, maxZoom: 16 },
      interactive: false, attributionControl: false, fadeDuration: 0, pixelRatio: 2, canvasContextAttributes: { preserveDrawingBuffer: true },
    });
    const it = map;
    let seen = false;
    it.on("sourcedata", (e) => { if (e.sourceId === MAP_SOURCE && e.tile) seen = true; });
    it.on("error", (e) => console.warn("Map:", e.error?.message));
    const ready = await Promise.race([
      new Promise<boolean>((done) => it.on("idle", () => { if (it.isStyleLoaded()) done(seen); })),
      // Slow internet: what is there by now is used.
      new Promise<boolean>((done) => { timer = setTimeout(() => done(seen), PATIENCE); }),
    ]);
    if (!ready) return null;
    const picture = Object.assign(document.createElement("canvas"), { width: W, height: TOP });
    picture.getContext("2d")!.drawImage(it.getCanvas(), 0, 0, W, TOP);
    const spots = new Map(parts.flat().map((p) => { const { x, y } = it.project([p[1], p[0]]); return [p, [x * 2, y * 2] as [number, number]]; }));
    return { picture, place: (p) => spots.get(p)! };
  } catch (e) {
    console.warn("Map:", (e as Error).message);
    return null;
  } finally {
    clearTimeout(timer);
    map?.remove();
    box.remove();
  }
}

/** Night hills under a chart grid, for a route without streets. */
function hills(c: CanvasRenderingContext2D) {
  c.fillStyle = "#0a1738"; c.fillRect(0, 0, W, TOP);
  shape(c, `M0 560L150 430 250 505 420 330 570 480 690 395 890 575 ${W} 505V${TOP}H0Z`, "#0f2150");
  shape(c, `M0 760L200 660 360 720 580 605 770 715 ${W} 640V${TOP}H0Z`, "#132a61");
  c.strokeStyle = "#1d3a76"; c.lineWidth = 2;
  for (let x = 90; x < W; x += 90) shape(c, `M${x} 0V${TOP}`, undefined, "#1d3a76", 2);
  for (let y = 90; y < TOP; y += 90) shape(c, `M0 ${y}H${W}`, undefined, "#1d3a76", 2);
}
function fitted(parts: Parts): Place {
  const [[x0, y0], [x1, y1]] = boundsOf(parts.flat()), wide = Math.cos((y0 * Math.PI) / 180), pad = 110;
  const scale = Math.min((W - pad * 2) / Math.max((x1 - x0) * wide, 0.0011), (TOP - pad * 2 - 40) / Math.max(y1 - y0, 0.0011));
  return (p) => [W / 2 + (p[1] - (x0 + x1) / 2) * wide * scale, TOP / 2 - 20 - (p[0] - (y0 + y1) / 2) * scale];
}

function trail(c: CanvasRenderingContext2D, parts: Parts, place: Place, ends: boolean) {
  c.lineJoin = c.lineCap = "round";
  const line = new Path2D();
  for (const part of parts) part.forEach((p, i) => { const [x, y] = place(p); if (i) line.lineTo(x, y); else line.moveTo(x, y); });
  for (const [color, width] of [[INK, 24], ["#22a7ff", 15], ["#c9f1ff", 5]] as const) { c.strokeStyle = color; c.lineWidth = width; c.stroke(line); }
  if (!ends) return;
  const [sx, sy] = place(parts[0][0]), [ex, ey] = place(parts.at(-1)!.at(-1)!);
  c.lineJoin = "round";
  shape(c, `M${sx} ${sy - 26}l26 26-26 26-26-26Z`, "#dff5ff", INK, 14);
  shape(c, `M${ex} ${ey}V${ey - 78}`, undefined, INK, 20);
  shape(c, `M${ex} ${ey}V${ey - 78}`, undefined, "#fff3cf", 9);
  shape(c, `M${ex + 3} ${ey - 80}h60l-17 20 17 20h-60Z`, "#ffc348", INK, 12);
}

/** The hunter in a ring, like on the Quests tab. */
async function portrait(c: CanvasRenderingContext2D, hero: PictureInput["hero"], x: number, y: number, r: number) {
  const face = new Image();
  face.src = hero.src;
  await face.decode();
  c.save();
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  c.strokeStyle = INK; c.lineWidth = r * 0.24; c.stroke();
  c.save(); c.clip();
  c.fillStyle = hero.sky; c.fillRect(x - r, y - r, r * 2, r * 2);
  c.fillStyle = hero.ray;
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r * 1.1, a, a + 0.26); c.fill(); }
  c.drawImage(face, x - r, y - r, r * 2, r * 2);
  c.restore();
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  c.strokeStyle = "#4cc3ff"; c.lineWidth = r * 0.11; c.stroke();
  for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { const s = r * 0.13; shape(c, `M${x + dx * r} ${y + dy * r - s}l${s} ${s}-${s} ${s}-${s}-${s}Z`, "#ffb834", INK, r * 0.05); }
  c.restore();
}

/** Draws it. `streets` in the answer says whether the street map made it in. */
export async function drawWalk({ act, parts, ends, streets, hero }: PictureInput): Promise<{ file: File; streets: boolean }> {
  const style = getComputedStyle(document.documentElement);
  // The names the app's own fonts were given when it was built.
  const display = style.getPropertyValue("--font-chakra"), body = style.getPropertyValue("--font-barlow");
  // Waits for them, but a missing one (or its stand-in, which not every device has) only changes the letters.
  await Promise.allSettled([`italic 700 40px ${display}`, `700 40px ${display}`, `500 40px ${body}`].map((f) => document.fonts.load(f)));

  const canvas = Object.assign(document.createElement("canvas"), PICTURE), c = canvas.getContext("2d")!;
  const write = (text: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = "left") => {
    c.font = font; c.textAlign = align; c.fillStyle = color; c.fillText(text, x, y);
    return c.measureText(text).width;
  };
  const map = streets && parts.length ? await streetsFor(parts) : null;
  if (map) c.drawImage(map.picture, 0, 0);
  else hills(c);
  if (parts.length) trail(c, parts, map?.place ?? fitted(parts), ends);

  // The panel under the map
  shape(c, `M0 ${TOP - 42}H610L690 ${TOP - 2}H${W}V${PICTURE.height}H0Z`, "#0e1d47");
  shape(c, `M0 ${TOP - 42}H610L690 ${TOP - 2}H${W}`, undefined, "#4cc3ff", 8);
  shape(c, `M640 ${PICTURE.height}L${W} ${TOP + 240}V${PICTURE.height}Z`, "#132b60");
  // Without a route, the hunter takes the map's place.
  await (parts.length ? portrait(c, hero, W - 205, TOP + 55, 145) : portrait(c, hero, W / 2, TOP / 2 - 15, 320));

  const day = new Intl.DateTimeFormat("en-PH", { month: "long", day: "numeric", year: "numeric", timeZone: "Asia/Manila" }).format(act.gps?.start);
  write(kindOf(act.type).label, 60, TOP + 62, `italic 700 60px ${display}`, "#ffffff");
  write(day, 60, TOP + 116, `500 38px ${body}`, "#a9bfe3");
  const far = write((act.km ?? 0).toFixed(2), 56, TOP + 270, `italic 700 168px ${display}`, "#ffc348");
  write("km", 56 + far + 24, TOP + 270, `italic 700 72px ${display}`, "#ffc348");
  const secs = act.gps?.secs ?? act.minutes * 60;
  [["Time", clock(secs)], [act.type === "bike" ? "Speed" : "Pace", speedText(act.type, (act.km ?? 0) * 1000, secs)]].forEach(([label, value], i) => {
    const x = 60 + i * 290;
    shape(c, `M${x} ${TOP + 312}V${TOP + 402}`, undefined, "#4cc3ff", 7);
    write(value, x + 24, TOP + 358, `700 50px ${display}`, "#ffffff");
    write(label, x + 24, TOP + 400, `500 34px ${body}`, "#a9bfe3");
  });
  write("FITQUEST", W - 56, TOP + 376, `italic 700 58px ${display}`, "#ffffff", "right");
  write(hero.line, W - 56, TOP + 420, `500 34px ${body}`, "#a9bfe3", "right");
  // The map's makers have to be named on it.
  if (map) {
    const credit = "© OpenStreetMap, OpenMapTiles, OpenFreeMap";
    c.font = `500 24px ${body}`;
    c.fillStyle = "#0a1434"; c.fillRect(0, 0, c.measureText(credit).width + 36, 42);
    write(credit, 18, 29, `500 24px ${body}`, "#dbe7ff");
  }
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
  if (!blob) throw new Error("The picture couldn't be made. Close other apps and try again.");
  return { file: new File([blob], `fitquest-${act.type}.png`, { type: "image/png" }), streets: !!map };
}
