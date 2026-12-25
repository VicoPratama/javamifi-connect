import type { Destination, Product } from "@/types";
import { fromPrice } from "@/lib/utils/product";
import type { MapDestination, MapRoute, MapView, RegionFilter } from "./map-types";

export const MAP_WIDTH = 1000;
export const HUB = "ID";
export const MIN_ZOOM = 1;
export const MAX_ZOOM = 7;

/** Illustrative links between destinations. They do not describe live traffic or carrier infrastructure. */
const ROUTES: [from: string, to: string][] = [
  ["ID", "SG"], ["ID", "JP"], ["ID", "KR"], ["ID", "AU"], ["ID", "TH"], ["ID", "AE"],
  ["SG", "GB"], ["SG", "FR"], ["SG", "DE"], ["SG", "US"],
];

export const REGION_VIEW: Record<RegionFilter, MapView> = {
  All: { center: [11, 12], zoom: 1 },
  Asia: { center: [112, 18], zoom: 2.4 },
  Europe: { center: [9, 49], zoom: 4.6 },
  Americas: { center: [-85, 32], zoom: 2.2 },
  Oceania: { center: [140, -24], zoom: 2.6 },
  "Middle East": { center: [50, 25], zoom: 3.6 },
};
/** Phones open closer in, because a full world map would leave markers too small to tap. */
export const PHONE_VIEW: MapView = { center: [82, 14], zoom: 1.7 };

/** Label placement for markers that sit close together. */
export const LABEL_SIDE: Record<string, "left" | "right" | "top" | "bottom"> = {
  SG: "left", ID: "bottom", TH: "left", KR: "left", JP: "right", GB: "left", FR: "bottom", DE: "right", AE: "bottom", US: "left", AU: "bottom",
};

export const buildRoutes = (destinations: MapDestination[]): MapRoute[] =>
  ROUTES.flatMap(([a, b]) => {
    const from = destinations.find((d) => d.code === a);
    const to = destinations.find((d) => d.code === b);
    return from && to ? [{ id: `${a}-${b}`, from, to }] : [];
  });

/** Lifted curve between two projected points. */
export function arc([x1, y1]: [number, number], [x2, y2]: [number, number]) {
  const distance = Math.hypot(x2 - x1, y2 - y1);
  const lift = Math.min(150, distance * 0.32);
  return `M${x1.toFixed(1)},${y1.toFixed(1)} Q${((x1 + x2) / 2).toFixed(1)},${((y1 + y2) / 2 - lift).toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
}

/** Joins catalogue rows into the small shape the map needs. Destinations without plans are left out. */
export function toMapDestinations(destinations: Destination[], products: Product[]): MapDestination[] {
  return destinations
    .filter((d) => d.productCount > 0)
    .map(({ code, isoNumeric, name, region, capital, latitude, longitude, networkProvider, networkType, productCount, startingPrice, isDemo }) => ({
      code, isoNumeric, name, region, capital, latitude, longitude, networkProvider, networkType, productCount, startingPrice, isDemo,
      plans: products
        .filter((p) => p.destinations.some((x) => x.code === code))
        .map((p) => ({ slug: p.slug, name: p.name, category: p.categoryName, price: fromPrice(p) }))
        .sort((a, b) => a.price - b.price),
    }));
}
