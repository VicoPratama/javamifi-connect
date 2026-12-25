import type { Product } from "@/types";
import type { VALIDITY_BUCKETS } from "./filters";

export type Length = keyof typeof VALIDITY_BUCKETS;
export interface Offer { name: string; href: string; dataGb: number | null; days: number; price: number }
/** Cheapest option for each destination, plan type and trip length, keyed "JP|esim|short". */
export type Offers = Record<string, Offer>;
export const offerKey = (code: string, category: string, length: string) => `${code}|${category}|${length}`;

const lengthOf = (days: number): Length => (days <= 7 ? "short" : days <= 15 ? "medium" : "long");

export function cheapestOffers(products: Product[]): Offers {
  const offers: Offers = {};
  for (const p of products) {
    if (p.stock === 0) continue;
    for (const v of p.variants) {
      const offer: Offer = { name: p.name, href: `/products/${p.slug}?variant=${v.id}`, dataGb: v.dataGb, days: v.validityDays, price: v.price };
      for (const d of p.destinations) {
        const key = offerKey(d.code, p.categorySlug, lengthOf(v.validityDays));
        if (!offers[key] || v.price < offers[key].price) offers[key] = offer;
      }
    }
  }
  return offers;
}

/** Lowest price per plan type for one destination, null when that type is not sold there. */
export function pricesByType(products: Product[], code: string): Record<string, number | null> {
  const prices: Record<string, number | null> = { esim: null, "pocket-wifi": null, "travel-sim": null };
  for (const p of products) {
    if (!p.destinations.some((d) => d.code === code)) continue;
    const low = Math.min(...p.variants.map((v) => v.price));
    prices[p.categorySlug] = Math.min(prices[p.categorySlug] ?? Infinity, low);
  }
  return prices;
}
