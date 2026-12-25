import type { Product } from "@/types";

export const SPLIT_DAYS = 7;

export interface SplitOption { code: string; name: string; wifi: number; esim: number; slug: string; variantId: string }

/** Destinations where both products sell the same plan, unlimited data for a week, so the comparison is like for like. */
export function splitOptions(products: Product[]): SplitOption[] {
  const plan = (code: string, category: string) => {
    const product = products.find((p) => p.categorySlug === category && p.destinations.length === 1 && p.destinations[0].code === code);
    const variant = product?.variants.find((v) => v.dataGb === null && v.validityDays === SPLIT_DAYS);
    return product && variant ? { product, variant } : null;
  };
  const places = new Map(products.filter((p) => p.destinations.length === 1).map((p) => [p.destinations[0].code, p.destinations[0].name]));
  return [...places].flatMap(([code, name]) => {
    const wifi = plan(code, "pocket-wifi"), esim = plan(code, "esim");
    return wifi && esim ? [{ code, name, wifi: wifi.variant.price, esim: esim.variant.price, slug: wifi.product.slug, variantId: wifi.variant.id }] : [];
  });
}
