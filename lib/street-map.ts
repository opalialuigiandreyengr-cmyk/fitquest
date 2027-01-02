"use client";

/** The map program, loaded only when a map is wanted. */
export async function loadMaps() {
  const maps = await import("maplibre-gl");
  maps.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);
  return maps;
}

export function boundsOf(points: readonly (readonly number[])[]): [[number, number], [number, number]] {
  const lats = points.map((p) => p[0]), lngs = points.map((p) => p[1]);
  return [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]];
}
