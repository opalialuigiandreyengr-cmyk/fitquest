import { kindOf, LIMITS, type Activity, type ActivityType } from "./activity";

/** A place on the way: latitude, longitude, seconds since the start without pauses, and metres so far. */
export type Spot = [lat: number, lng: number, secs: number, m: number];
/** A walk, run or ride being recorded. Kept on the phone, so closing the app doesn't lose it. */
export type Track = {
  id: string;
  type: ActivityType;
  start: number;
  /** When it was paused. Missing while it runs. */
  pausedAt?: number;
  pausedMs: number;
  spots: Spot[];
  /** The next place starts a new stretch: after a pause, what was covered in between doesn't count. */
  fresh?: boolean;
  /** Places in a row that were too far off to believe. */
  odd?: number;
  /** Seconds without GPS, such as when the phone was locked. They were bridged with a straight line. */
  blind?: number;
};
export type Fix = { lat: number; lng: number; /** How far off it may be, in metres. */ accuracy: number; at: number };

/** GPS that could be this many metres off is no use. */
export const MAX_ERROR = 40;
const BLIND_SECS = 45;

export const newTrack = (id: string, type: ActivityType, at: number): Track => ({ id, type, start: at, pausedMs: 0, spots: [] });
export const secsOf = (t: Track, now: number) => Math.max(0, ((t.pausedAt ?? now) - t.start - t.pausedMs) / 1000);
export const metersOf = (t: Track) => t.spots.at(-1)?.[3] ?? 0;
export const pauseTrack = (t: Track, at: number): Track => (t.pausedAt ? t : { ...t, pausedAt: at });
export function resumeTrack({ pausedAt, ...t }: Track, at: number): Track {
  return pausedAt ? { ...t, pausedMs: t.pausedMs + at - pausedAt, fresh: true } : t;
}

const RAD = Math.PI / 180;
/** Metres between two places. */
export function metersBetween(a: readonly number[], b: readonly number[]): number {
  const h = Math.sin(((b[0] - a[0]) * RAD) / 2) ** 2 + Math.cos(a[0] * RAD) * Math.cos(b[0] * RAD) * Math.sin(((b[1] - a[1]) * RAD) / 2) ** 2;
  return 12_742_000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Adds a GPS reading. The same track comes back when it says nothing new. */
export function addFix(t: Track, fix: Fix): Track {
  if (t.pausedAt || fix.accuracy > MAX_ERROR || ![fix.lat, fix.lng].every(Number.isFinite)) return t;
  const last = t.spots.at(-1), secs = Math.round(secsOf(t, fix.at) * 10) / 10;
  const spot = (m: number): Spot => [Math.round(fix.lat * 1e6) / 1e6, Math.round(fix.lng * 1e6) / 1e6, secs, Math.round(m * 10) / 10];
  const { fresh, odd, ...rest } = t;
  if (!last || fresh) return { ...rest, spots: [...t.spots, spot(last?.[3] ?? 0)] };

  const far = metersBetween(last, [fix.lat, fix.lng]), took = secs - last[2];
  if (took <= 0) return t;
  // Standing still, GPS wanders by a few metres.
  if (far < Math.max(5, Math.min(fix.accuracy, 24) / 2)) return odd ? rest : t;
  if ((far / took) * 3.6 > kindOf(t.type).fast!) {
    // One wild reading is dropped. When they keep coming, the last good one was the wrong one.
    return (odd ?? 0) < 4 ? { ...t, odd: (odd ?? 0) + 1 } : { ...rest, spots: [...t.spots, spot(last[3])] };
  }
  return { ...rest, spots: [...t.spots, spot(last[3] + far)], ...(took > BLIND_SECS && { blind: Math.round((t.blind ?? 0) + took) }) };
}

/** When a distance was reached, in seconds, between the two places around it. */
function secsAt(spots: Spot[], m: number): number {
  const i = spots.findIndex((s) => s[3] >= m);
  if (i <= 0) return spots[0]?.[2] ?? 0;
  const [a, b] = [spots[i - 1], spots[i]];
  return b[3] === a[3] ? a[2] : a[2] + ((m - a[3]) / (b[3] - a[3])) * (b[2] - a[2]);
}
/** Seconds for each full kilometre. */
export function splitsOf(spots: Spot[]): number[] {
  const full = Math.floor((spots.at(-1)?.[3] ?? 0) / 1000);
  const at = Array.from({ length: full + 1 }, (_, i) => (i ? secsAt(spots, i * 1000) : 0));
  return at.slice(1).map((s, i) => Math.max(1, Math.round(s - at[i])));
}
/** The fastest stretch of a length, starting anywhere. */
export function bestOver(spots: Spot[], m: number): number | undefined {
  let best: number | undefined, from = 0;
  for (const s of spots) {
    if (s[3] < m) continue;
    while (from + 1 < spots.length && spots[from + 1][3] <= s[3] - m) from++;
    const a = spots[from], b = spots[from + 1];
    const start = b[3] === a[3] ? b[2] : a[2] + ((s[3] - m - a[3]) / (b[3] - a[3])) * (b[2] - a[2]);
    if (best === undefined || s[2] - start < best) best = s[2] - start;
  }
  return best === undefined ? undefined : Math.max(1, Math.round(best));
}
/** Metres and seconds of about the last minute, for the pace right now. */
export function lately(t: Track, now: number, span = 45): { m: number; secs: number } {
  const secs = secsOf(t, now), from = t.spots.findLast((s) => s[2] <= secs - span) ?? t.spots[0];
  return from ? { m: metersOf(t) - from[3], secs: secs - from[2] } : { m: 0, secs: 0 };
}

/** Leaves out places that hardly bend the line, so a route stays small. */
export function simpler(spots: readonly (readonly number[])[], off: number): (readonly number[])[] {
  if (spots.length < 3) return [...spots];
  const keep = new Set([0, spots.length - 1]), todo = [[0, spots.length - 1]];
  const wide = Math.cos(spots[0][0] * RAD) * 111_320;
  const xy = (i: number) => [spots[i][1] * wide, spots[i][0] * 110_540];
  while (todo.length) {
    const [from, to] = todo.pop()!, [ax, ay] = xy(from), [bx, by] = xy(to);
    const long = (bx - ax) ** 2 + (by - ay) ** 2;
    let most = 0, at = 0;
    for (let i = from + 1; i < to; i++) {
      const [x, y] = xy(i), k = long ? Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / long)) : 0;
      const d = Math.hypot(x - ax - k * (bx - ax), y - ay - k * (by - ay));
      if (d > most) { most = d; at = i; }
    }
    if (most > off) { keep.add(at); todo.push([from, at], [at, to]); }
  }
  return spots.filter((_, i) => keep.has(i));
}

/** A route as short text, in Google's polyline format, good to about a metre. */
export function packRoute(spots: readonly (readonly number[])[]): string {
  let out = "", lat = 0, lng = 0;
  const put = (n: number) => { let v = n < 0 ? ~(n << 1) : n << 1; while (v >= 32) { out += String.fromCharCode((32 | (v & 31)) + 63); v >>= 5; } out += String.fromCharCode(v + 63); };
  for (const s of spots) {
    const y = Math.round(s[0] * 1e5), x = Math.round(s[1] * 1e5);
    put(y - lat); put(x - lng);
    lat = y; lng = x;
  }
  return out;
}
export function openRoute(text: string): [number, number][] {
  const out: [number, number][] = [];
  let i = 0, lat = 0, lng = 0;
  const take = () => { let shift = 0, v = 0, b = 0; do { b = text.charCodeAt(i++) - 63; v |= (b & 31) << shift; shift += 5; } while (b >= 32 && i < text.length); return v & 1 ? ~(v >> 1) : v >> 1; };
  while (i < text.length) { lat += take(); lng += take(); out.push([lat / 1e5, lng / 1e5]); }
  return out;
}

/** Nobody moved for this long at the end, so the recording was probably forgotten. */
export const IDLE_SECS = 600;
/** When it really ended. A forgotten recording ends at the last place. */
export function endOf(t: Track, now: number): { secs: number; idle: boolean } {
  const secs = secsOf(t, now), last = t.spots.at(-1)?.[2];
  return last !== undefined && secs - last > IDLE_SECS ? { secs: last, idle: true } : { secs, idle: false };
}

/** A finished track as an exercise. Null when it was too short to mean anything. */
export function finishTrack(t: Track, now: number, withRoute = true): Activity | null {
  const secs = Math.round(endOf(t, now).secs), km = Math.round(metersOf(t) / 10) / 100;
  if (secs < 60 || km < 0.05) return null;
  let route = "";
  for (let off = 3; withRoute && (!route || route.length > LIMITS.route); off *= 2) route = packRoute(simpler(t.spots, off));
  const best1 = bestOver(t.spots, 1000), best5 = bestOver(t.spots, 5000);
  return {
    id: t.id, type: t.type, minutes: Math.min(LIMITS.minutes, Math.max(1, Math.round(secs / 60))), km: Math.min(LIMITS.km, km),
    gps: { start: t.start, secs: Math.min(LIMITS.minutes * 60, secs), splits: splitsOf(t.spots), ...(best1 && { best1 }), ...(best5 && { best5 }), ...(route && { route }) },
  };
}
