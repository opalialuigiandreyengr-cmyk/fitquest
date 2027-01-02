import type { DataDrivenPropertyValueSpecification, FilterSpecification, StyleSpecification } from "maplibre-gl";

/**
 * FitQuest's own night look for a real street map. The map is OpenStreetMap's, served by OpenFreeMap, which is free, open
 * source, and has no keys, accounts or cookies. Its layers follow the OpenMapTiles layout.
 */
export const MAP_HOST = "https://tiles.openfreemap.org";
export const MAP_SOURCE = "osm";

const on = (...classes: string[]): FilterSpecification => ["match", ["get", "class"], classes, true, false];
/** A width that grows with zoom, like a road seen from closer by. */
const wide = (at13: number, at18: number): DataDrivenPropertyValueSpecification<number> => ["interpolate", ["exponential", 1.5], ["zoom"], 10, at13 / 3, 13, at13, 18, at18];
const NAME: DataDrivenPropertyValueSpecification<string> = ["coalesce", ["get", "name_en"], ["get", "name:latin"], ["get", "name"]];
const font = ["Noto Sans Regular"], halo = { "text-halo-color": "#0a1434", "text-halo-width": 1.6 };
const round = { "line-cap": "round", "line-join": "round" } as const;
const base = { source: MAP_SOURCE } as const;
const MAJOR = ["motorway", "trunk", "primary"], MIDDLE = ["secondary", "tertiary"], MINOR = ["minor", "service", "track", "busway"];

export const mapStyle: StyleSpecification = {
  version: 8,
  sources: { [MAP_SOURCE]: { type: "vector", url: `${MAP_HOST}/planet` } },
  glyphs: `${MAP_HOST}/fonts/{fontstack}/{range}.pbf`,
  layers: [
    { id: "ground", type: "background", paint: { "background-color": "#102048" } },
    { id: "homes", type: "fill", ...base, "source-layer": "landuse", filter: on("residential", "suburb", "neighbourhood"), paint: { "fill-color": "#13264f" } },
    { id: "places", type: "fill", ...base, "source-layer": "landuse", filter: on("school", "university", "college", "hospital", "stadium", "pitch", "playground", "track", "cemetery"), paint: { "fill-color": "#1a3163" } },
    { id: "green", type: "fill", ...base, "source-layer": "landcover", filter: on("wood", "grass", "farmland", "wetland"), paint: { "fill-color": "#14404f" } },
    { id: "parks", type: "fill", ...base, "source-layer": "park", paint: { "fill-color": "#14404f", "fill-opacity": 0.7 } },
    { id: "sand", type: "fill", ...base, "source-layer": "landcover", filter: on("sand"), paint: { "fill-color": "#37406a" } },
    { id: "water", type: "fill", ...base, "source-layer": "water", paint: { "fill-color": "#0a5a8c" } },
    { id: "rivers", type: "line", ...base, "source-layer": "waterway", layout: round, paint: { "line-color": "#0a5a8c", "line-width": wide(1, 8) } },
    { id: "buildings", type: "fill", ...base, "source-layer": "building", minzoom: 14, paint: { "fill-color": "#1e3670", "fill-outline-color": "#2b4a8f" } },
    { id: "paths", type: "line", ...base, "source-layer": "transportation", minzoom: 14, filter: on("path", "pier"), layout: round, paint: { "line-color": "#6f8fc9", "line-width": wide(0.8, 3), "line-dasharray": [1, 2] } },
    { id: "rail", type: "line", ...base, "source-layer": "transportation", minzoom: 12, filter: on("rail", "transit"), paint: { "line-color": "#7a6fb5", "line-width": wide(1, 3), "line-dasharray": [3, 2] } },
    { id: "minor-edge", type: "line", ...base, "source-layer": "transportation", minzoom: 13, filter: on(...MINOR), layout: round, paint: { "line-color": "#0a1434", "line-width": wide(2.4, 19) } },
    { id: "middle-edge", type: "line", ...base, "source-layer": "transportation", filter: on(...MIDDLE), layout: round, paint: { "line-color": "#0a1434", "line-width": wide(4.4, 26) } },
    { id: "major-edge", type: "line", ...base, "source-layer": "transportation", filter: on(...MAJOR), layout: round, paint: { "line-color": "#0a1434", "line-width": wide(6, 33) } },
    { id: "minor", type: "line", ...base, "source-layer": "transportation", minzoom: 12, filter: on(...MINOR), layout: round, paint: { "line-color": "#34528f", "line-width": wide(1.4, 15) } },
    { id: "middle", type: "line", ...base, "source-layer": "transportation", filter: on(...MIDDLE), layout: round, paint: { "line-color": "#4a6bb0", "line-width": wide(2.8, 21) } },
    { id: "major", type: "line", ...base, "source-layer": "transportation", filter: on(...MAJOR), layout: round, paint: { "line-color": "#6283c9", "line-width": wide(4, 27) } },
    { id: "street-names", type: "symbol", ...base, "source-layer": "transportation_name", minzoom: 13, layout: { "symbol-placement": "line", "text-field": NAME, "text-font": font, "text-size": ["interpolate", ["linear"], ["zoom"], 13, 11, 18, 15] }, paint: { "text-color": "#c9d8f5", ...halo } },
    { id: "water-names", type: "symbol", ...base, "source-layer": "water_name", layout: { "text-field": NAME, "text-font": font, "text-size": 13, "text-max-width": 6 }, paint: { "text-color": "#8fd2f5", ...halo } },
    { id: "landmarks", type: "symbol", ...base, "source-layer": "poi", minzoom: 15, filter: ["<=", ["get", "rank"], 14], layout: { "text-field": NAME, "text-font": font, "text-size": 12, "text-max-width": 8 }, paint: { "text-color": "#a9bfe3", ...halo } },
    { id: "areas", type: "symbol", ...base, "source-layer": "place", filter: on("city", "town", "village", "suburb", "quarter", "neighbourhood", "hamlet"), layout: { "text-field": NAME, "text-font": font, "text-size": ["match", ["get", "class"], "city", 19, "town", 16, 14], "text-max-width": 8 }, paint: { "text-color": "#ffffff", ...halo } },
  ],
};
