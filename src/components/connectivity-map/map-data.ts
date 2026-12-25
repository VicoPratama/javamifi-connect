import type { MapDestination, MapRoute, MapView, RegionFilter } from "./map-types";

export const MAP_WIDTH = 1000;
export const MAP_HEIGHT = 460;
export const HUB = "ID";
export const MIN_ZOOM = 1;
export const MAX_ZOOM = 7;

/** Illustrative links between destinations. They do not describe live traffic or carrier infrastructure. */
const ROUTES: [from: string, to: string][] = [
  ["ID", "SG"], ["ID", "JP"], ["ID", "KR"], ["ID", "AU"], ["ID", "TH"], ["ID", "AE"],
  ["SG", "GB"], ["SG", "FR"], ["SG", "DE"], ["SG", "US"],
];

export const REGION_VIEW: Record<RegionFilter, MapView> = {
  All: { x: 500, y: 230, zoom: 1 },
  Asia: { x: 783, y: 211, zoom: 2.4 },
  Europe: { x: 495, y: 105, zoom: 4.6 },
  Americas: { x: 241, y: 160, zoom: 2.2 },
  Oceania: { x: 857, y: 339, zoom: 2.6 },
  "Middle East": { x: 608, y: 178, zoom: 3.6 },
};
/** Phones open closer in, because a full world map would leave markers too small to tap. */
export const PHONE_VIEW: MapView = { x: 705, y: 230, zoom: 1.75 };

/** Label placement for markers that sit close together. */
export const LABEL_SIDE: Record<string, "left" | "right" | "bottom"> = {
  SG: "left", ID: "bottom", TH: "left", KR: "left", JP: "right", GB: "left", FR: "bottom", DE: "right", AE: "bottom", US: "left", AU: "bottom",
};

/** A few screen pixels apart, so London and Paris can both be hit on the world view. */
export const NUDGE: Record<string, [x: number, y: number]> = { GB: [-5, -5], FR: [1, 5], DE: [4, 0] };

export const buildRoutes = (destinations: MapDestination[]): MapRoute[] =>
  ROUTES.flatMap(([a, b]) => {
    const from = destinations.find((d) => d.code === a);
    const to = destinations.find((d) => d.code === b);
    return from && to ? [{ id: `${a}-${b}`, from, to }] : [];
  });

interface Point { x: number; y: number }
const lifted = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - Math.min(150, Math.hypot(b.x - a.x, b.y - a.y) * 0.32) });

/** Lifted curve between two map points. */
export function arc(from: Point, to: Point) {
  const c = lifted(from, to);
  return `M${from.x},${from.y} Q${c.x.toFixed(1)},${c.y.toFixed(1)} ${to.x},${to.y}`;
}

/** Point at t (0 to 1) on the same curve. */
export function arcPoint(from: Point, to: Point, t: number): Point {
  const c = lifted(from, to), u = 1 - t;
  return { x: u * u * from.x + 2 * u * t * c.x + t * t * to.x, y: u * u * from.y + 2 * u * t * c.y + t * t * to.y };
}
