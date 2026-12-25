import type { Product } from "@/types";

/** One Pocket WiFi serves this many devices. */
export const DEVICES_PER_WIFI = 5;
/** Planning figure used to pick a data size. Shown to the visitor next to the result. */
export const GB_PER_DAY = 1;
export const TRIP_TYPES = ["esim", "travel-sim", "pocket-wifi"] as const;
export type TripType = (typeof TRIP_TYPES)[number];

/** The part of the catalogue the trip planner needs, small enough to send with the page. */
export interface TripPlan { slug: string; type: TripType; name: string; codes: string[]; stock: number | null; variants: { id: string; gb: number | null; days: number; price: number }[] }
export interface TripOption { type: TripType; name: string; slug: string; variantId: string; gb: number | null; days: number; units: number; total: number; perPerson: number; enough: boolean }

export const toTripPlans = (products: Product[]): TripPlan[] =>
  products.flatMap((p) => {
    const type = TRIP_TYPES.find((t) => t === p.categorySlug);
    return type ? [{ slug: p.slug, type, name: p.name, codes: p.destinations.map((d) => d.code), stock: p.stock, variants: p.variants.map((v) => ({ id: v.id, gb: v.dataGb, days: v.validityDays, price: v.price })) }] : [];
  });

/** The cheapest in-stock way to cover the whole trip for everyone, per product type, lowest total first. */
export function planTrip(plans: TripPlan[], code: string, days: number, people: number): TripOption[] {
  return TRIP_TYPES.flatMap((type) => {
    const units = type === "pocket-wifi" ? Math.ceil(people / DEVICES_PER_WIFI) : people;
    const options = plans
      .filter((p) => p.type === type && p.codes.includes(code) && (p.stock === null || p.stock >= units))
      .flatMap((p) => p.variants.filter((v) => v.days >= days).map((v) => ({ p, v, enough: v.gb === null || v.gb >= days * GB_PER_DAY })));
    // Without a plan that is large enough, offer the largest one and say so.
    const best = options.some((o) => o.enough)
      ? options.filter((o) => o.enough).sort((a, b) => a.v.price - b.v.price)[0]
      : options.sort((a, b) => (b.v.gb ?? 0) - (a.v.gb ?? 0) || a.v.price - b.v.price)[0];
    if (!best) return [];
    const total = best.v.price * units;
    return [{ type, name: best.p.name, slug: best.p.slug, variantId: best.v.id, gb: best.v.gb, days: best.v.days, units, total, perPerson: Math.ceil(total / people), enough: best.enough }];
  }).sort((a, b) => a.total - b.total);
}
