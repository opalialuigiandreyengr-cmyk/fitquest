import { metersBetween } from "./track";

type Place = readonly number[];
/** Around the start and the end, this many metres are left out of a shared picture. */
const HIDE_M = 250;
/** The hidden circle is moved by up to this much, so its middle doesn't point at someone's door. */
const SHIFT_M = 120;
const STEP_M = 10;

/** A number from 0 to 1 that is always the same for the same text. */
function chance(text: string): number {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  // Spreads the last characters over all of it, so near-alike texts end up far apart.
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}
/** A place near this one: always the same one for the same route. */
function near([lat, lng]: Place, seed: string): Place {
  const turn = chance(`${seed} turn`) * 2 * Math.PI, far = Math.sqrt(chance(`${seed} far`)) * SHIFT_M;
  return [lat + (Math.cos(turn) * far) / 110_540, lng + (Math.sin(turn) * far) / (111_320 * Math.cos((lat * Math.PI) / 180))];
}

/** The parts of a route that are well away from where it began and ended, which is often home. Empty when nothing is. */
export function hideEnds(points: readonly Place[], seed: string): Place[][] {
  if (points.length < 2) return [];
  const around = [near(points[0], `${seed} a`), near(points.at(-1)!, `${seed} b`)];
  const parts: Place[][] = [[]];
  const add = (p: Place) => {
    if (around.every((c) => metersBetween(c, p) > HIDE_M)) parts.at(-1)!.push(p);
    else if (parts.at(-1)!.length) parts.push([]);
  };
  add(points[0]);
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]], n = Math.max(1, Math.ceil(metersBetween(a, b) / STEP_M));
    for (let k = 1; k <= n; k++) add([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  return parts.filter((p) => p.length > 2);
}
