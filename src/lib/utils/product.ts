import type { Product, Variant } from "@/types";

export const defaultVariant = (product: Pick<Product, "variants">): Variant =>
  product.variants.find((v) => v.isDefault) ?? product.variants[0];

export const fromPrice = (product: Pick<Product, "variants">) => Math.min(...product.variants.map((v) => v.price));

/** Distinct data allowances, smallest first, unlimited last. */
export const dataOptions = (variants: Variant[]) =>
  [...new Set(variants.map((v) => v.dataGb))].sort((a, b) => (a ?? Infinity) - (b ?? Infinity));

export const validityOptions = (variants: Variant[], dataGb: number | null) =>
  variants.filter((v) => v.dataGb === dataGb).map((v) => v.validityDays).sort((a, b) => a - b);

/** Exact match, or the closest validity inside the chosen data allowance. */
export function resolveVariant(variants: Variant[], dataGb: number | null, days: number): Variant | undefined {
  return variants
    .filter((v) => v.dataGb === dataGb)
    .sort((a, b) => Math.abs(a.validityDays - days) - Math.abs(b.validityDays - days))[0];
}

export const destinationLabel = (product: Pick<Product, "destinations">) => {
  const [first] = product.destinations;
  if (!first) return "";
  if (product.destinations.length === 1) return first.name;
  return product.destinations.length <= 3
    ? product.destinations.map((d) => d.name).join(", ")
    : `${product.destinations.length} destinations`;
};
