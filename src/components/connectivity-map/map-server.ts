import "server-only";
import { geoNaturalEarth1 } from "d3-geo";
import { fromPrice } from "@/lib/utils/product";
import type { Destination, Product } from "@/types";
import type { MapDestination } from "./map-types";

// Must match scripts/build-map.mjs, which draws the countries with the same projection.
const projection = geoNaturalEarth1().rotate([-11, 0, 0]).scale(187).translate([500, 260]);

/** Joins catalogue rows into the small shape the map needs. Destinations without plans are left out. */
export function toMapDestinations(destinations: Destination[], products: Product[]): MapDestination[] {
  return destinations.filter((d) => d.productCount > 0).flatMap((d) => {
    const at = projection([d.longitude, d.latitude]);
    if (!at) return [];
    const { code, isoNumeric, name, region, capital, networkProvider, networkType, productCount, startingPrice, isDemo } = d;
    return [{
      code, isoNumeric, name, region, capital, networkProvider, networkType, productCount, startingPrice, isDemo,
      x: Math.round(at[0] * 10) / 10,
      y: Math.round(at[1] * 10) / 10,
      plans: products
        .filter((p) => p.destinations.some((x) => x.code === code))
        .map((p) => ({ slug: p.slug, name: p.name, category: p.categoryName, price: fromPrice(p) }))
        .sort((a, b) => a.price - b.price),
    }];
  });
}
