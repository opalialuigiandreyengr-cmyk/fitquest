"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { GeoJSONSource, Map as StreetMap, Marker } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { MAP_SOURCE, mapStyle } from "@/lib/map-style";
import { RouteArt } from "./art/route-art";
import { Icon } from "./icons";

type Points = readonly (readonly number[])[];
const INK = "#070a1e", PATIENCE = 12_000;
const START = `<svg width="26" height="26" viewBox="0 0 26 26"><path d="M13 2l11 11-11 11L2 13Z" fill="#dff5ff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></svg>`;
const END = `<svg width="32" height="36" viewBox="0 0 32 36" stroke="${INK}" stroke-linejoin="round" stroke-linecap="round"><path d="M5 33V4" stroke-width="7"/><path d="M5 33V4" stroke="#fff3cf" stroke-width="3"/><path d="M6 3h23l-6 7 6 7H6Z" fill="#ffc348" stroke-width="2.500"/></svg>`;
const HERE = `<svg class="map-here" width="44" height="44" viewBox="0 0 44 44"><circle class="route-ping" cx="22" cy="22" r="9" fill="none" stroke="#ffc348" stroke-width="3"/><circle cx="22" cy="22" r="8" fill="#ffc348" stroke="${INK}" stroke-width="3"/></svg>`;

const lineOf = (points: Points) => ({ type: "Feature" as const, properties: {}, geometry: { type: "LineString" as const, coordinates: points.map((p) => [p[1], p[0]]) } });
function boundsOf(points: Points): [[number, number], [number, number]] {
  const lats = points.map((p) => p[0]), lngs = points.map((p) => p[1]);
  return [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]];
}

/** Draws the street map into `box`, and says when it can be seen. */
function useStreets(box: React.RefObject<HTMLDivElement | null>, points: Points, live: boolean, free: boolean) {
  const [state, setState] = useState<"waiting" | "ready" | "failed">("waiting");
  const map = useRef<{ it: StreetMap; end: Marker; drawn: boolean }>(undefined);
  const latest = useRef(points);
  const some = points.length > 0;

  useEffect(() => {
    if (!some || !box.current) return;
    let gone = false, seen = false, street: StreetMap | undefined;
    const timer = setTimeout(() => { if (!seen && !gone) setState("failed"); }, PATIENCE);
    (async () => {
      const { Map, Marker, setWorkerUrl } = await import("maplibre-gl");
      if (gone || !box.current) return;
      setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);
      const at = latest.current, still = !document.documentElement.matches('[data-effects="full"]');
      street = new Map({
        container: box.current, style: mapStyle, bounds: boundsOf(at), fitBoundsOptions: { padding: 36, maxZoom: 16 }, maxZoom: 18,
        interactive: free, attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false, fadeDuration: still ? 0 : 200,
      });
      street.touchZoomRotate?.disableRotation();
      const pin = (svg: string, p: readonly number[], anchor: "center" | "bottom-left", offset?: [number, number]) => {
        const element = document.createElement("div");
        element.innerHTML = svg;
        // The picture as a whole has its own description.
        element.ariaHidden = "true";
        return new Marker({ element, anchor, offset }).setLngLat([p[1], p[0]]).addTo(street!);
      };
      pin(START, at[0], "center");
      const own = { it: street, end: live ? pin(HERE, at.at(-1)!, "center") : pin(END, at.at(-1)!, "bottom-left", [-5, 3]), drawn: false };
      map.current = own;
      street.on("sourcedata", (e) => {
        if (seen || e.sourceId !== MAP_SOURCE || !e.tile) return;
        seen = true;
        setState("ready");
      });
      // Without internet, tiles fail one by one. The drawn route stays until the first one is here.
      street.on("error", (e) => console.warn("Map:", e.error?.message));
      street.on("style.load", () => {
        const line = { "line-cap": "round", "line-join": "round" } as const;
        street!.addSource("route", { type: "geojson", data: lineOf(latest.current) });
        for (const [id, color, width] of [["edge", INK, 9], ["trail", "#22a7ff", 6], ["shine", "#c9f1ff", 2]] as const) street!.addLayer({ id: `route-${id}`, type: "line", source: "route", layout: line, paint: { "line-color": color, "line-width": width } });
        own.drawn = true;
      });
    })().catch((e: Error) => { console.warn("Map:", e.message); if (!gone) setState("failed"); });
    return () => { gone = true; clearTimeout(timer); map.current = undefined; street?.remove(); };
  }, [box, some, live, free]);

  useEffect(() => {
    latest.current = points;
    const own = map.current, last = points.at(-1);
    if (!own || !last) return;
    if (own.drawn) void own.it.getSource<GeoJSONSource>("route")?.setData(lineOf(points));
    own.end.setLngLat([last[1], last[0]]);
    if (live && !free) own.it.fitBounds(boundsOf(points), { padding: 36, maxZoom: 16, duration: 400 });
  }, [points, live, free]);
  return state;
}

/** Whoever made the map has to be named on it. */
const Credit = () => (
  <p className="map-credit">
    <a href="https://openfreemap.org" target="_blank" rel="noreferrer">OpenFreeMap</a> <a href="https://www.openmaptiles.org" target="_blank" rel="noreferrer">© OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>
  </p>
);

/** A route on a real street map. Where the map can't load, such as without internet, the drawn route takes its place. */
export function RouteMap({ points, live = false, label, free = false }: { points: Points; live?: boolean; label: string; free?: boolean }) {
  const box = useRef<HTMLDivElement>(null), [big, setBig] = useState(false);
  const state = useStreets(box, points, live, free);
  return (
    <div>
      <div className={free ? "street-map street-map-big" : "street-map"} data-state={state}>
        {state !== "ready" && <RouteArt points={points} live={live} label={label} height={260} className="absolute inset-0 size-full" />}
        <div className="street-map-view" role="img" aria-label={`${label}, on a street map`} aria-hidden={state !== "ready"}><div ref={box} className="size-full" /></div>
        {!free && state === "ready" && <button type="button" className="sheet-nav map-open" aria-label="Open the big map" onClick={() => setBig(true)}><Icon name="search" /></button>}
      </div>
      {/* Under the map, never on it: a wide box on top made Chrome cut off the map's edges. */}
      {state === "ready" && <Credit />}
      {state === "failed" && points.length > 0 && <p role="status" className="p-3 text-base text-mist">The street map couldn&apos;t load, so this is the drawn route. Your route is safe.</p>}
      {big && <BigMap points={points} live={live} label={label} onClose={() => setBig(false)} />}
    </div>
  );
}

/** The whole screen, to move around and zoom with two fingers. */
function BigMap({ onClose, ...map }: { points: Points; live: boolean; label: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), [leaving, setLeaving] = useState(false);
  useEffect(() => ref.current?.showModal(), []);
  function close() {
    setLeaving(true);
    setTimeout(() => ref.current?.close(), 240);
  }
  return (
    <dialog ref={ref} onClose={onClose} onCancel={(e) => { e.preventDefault(); close(); }} aria-label="Map" className={`sheet map-sheet ${leaving ? "sheet-leaving" : ""}`}>
      <div className="sheet-head mx-0!">
        <h2 className="min-w-0 flex-1 font-display text-2xl leading-tight font-semibold">Map</h2>
        <button type="button" className="sheet-nav" aria-label="Close" onClick={close}><Icon name="close" /></button>
      </div>
      {/* A live map follows you. This one stays where you move it. */}
      <RouteMap {...map} free />
    </dialog>
  );
}
