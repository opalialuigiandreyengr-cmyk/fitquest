import { describe, expect, it } from "vitest";
import { hideEnds } from "@/lib/share-route";
import { metersBetween } from "@/lib/track";

/** So many metres north and east of a place in Manila. */
const at = (n: number, e = 0): [number, number] => [14.58 + n / 111_195, 120.98 + e / (111_195 * Math.cos((14.58 * Math.PI) / 180))];
const ids = Array.from({ length: 40 }, (_, i) => `walk-${i}`);

describe("hiding where a route began and ended", () => {
  it("keeps the middle, and never shows anything close to either end", () => {
    const way = [at(0), at(3000)];
    for (const id of ids) {
      const parts = hideEnds(way, id);
      expect(parts).toHaveLength(1);
      for (const p of parts[0]) expect(Math.min(metersBetween(p, way[0]), metersBetween(p, way[1]))).toBeGreaterThan(125);
      expect(metersBetween(parts[0][0], parts[0].at(-1)!)).toBeGreaterThan(2200);
    }
  });
  it("hides every time it passes home, not only the first and last", () => {
    for (const id of ids) {
      const parts = hideEnds([at(0), at(1500), at(0, 20), at(-1500), at(0)], id);
      expect(parts.length).toBe(2);
      for (const p of parts.flat()) expect(metersBetween(p, at(0))).toBeGreaterThan(125);
    }
  });
  it("shows nothing of a walk around the block", () => {
    expect(hideEnds([at(0), at(60), at(60, 60), at(0, 60), at(0)], "a")).toEqual([]);
    expect(hideEnds([at(0)], "a")).toEqual([]);
  });
  it("doesn't put home in the middle of the gap, and is the same each time", () => {
    const gaps = ids.map((id) => metersBetween(hideEnds([at(0), at(3000)], id)[0][0], at(0)));
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeGreaterThan(100);
    expect(hideEnds([at(0), at(3000)], "x")).toEqual(hideEnds([at(0), at(3000)], "x"));
  });
});
