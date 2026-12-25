import type { Product } from "@/types";
import { fromPrice } from "./product";

export const SORTS = { popular: "Most popular", "price-asc": "Price: low to high", "price-desc": "Price: high to low", data: "Most data" } as const;
export const DATA_BUCKETS = { small: "Up to 5 GB", medium: "6 to 15 GB", large: "Over 15 GB", unlimited: "Unlimited" } as const;
export const VALIDITY_BUCKETS = { short: "Up to 7 days", medium: "8 to 15 days", long: "Over 15 days" } as const;

export interface ProductFilters {
  search: string;
  categories: string[];
  destination: string;
  data: string[];
  validity: string[];
  maxPrice: number | null;
  inStock: boolean;
  fiveG: boolean;
  sort: keyof typeof SORTS;
}

const list = (v: string | null) => (v ? v.split(",").filter(Boolean) : []);

export function parseFilters(q: URLSearchParams): ProductFilters {
  const sort = q.get("sort") ?? "";
  return {
    search: q.get("search") ?? "",
    categories: list(q.get("category")),
    destination: (q.get("destination") ?? "").toUpperCase(),
    data: list(q.get("data")),
    validity: list(q.get("validity")),
    maxPrice: Number(q.get("maxPrice")) || null,
    inStock: q.get("inStock") === "true",
    fiveG: q.get("5g") === "true",
    sort: sort in SORTS ? (sort as ProductFilters["sort"]) : "popular",
  };
}

const dataBucket = (gb: number | null) => (gb === null ? "unlimited" : gb <= 5 ? "small" : gb <= 15 ? "medium" : "large");
const validityBucket = (days: number) => (days <= 7 ? "short" : days <= 15 ? "medium" : "long");

/**
 * Data, validity and price must match on the SAME option, so a result always
 * contains at least one plan that satisfies every filter. Non-matching options are dropped.
 */
export function filterProducts(products: Product[], f: ProductFilters): Product[] {
  const words = f.search.toLowerCase().split(/\s+/).filter(Boolean);
  const matched = products.flatMap((p) => {
    if (f.categories.length && !f.categories.includes(p.categorySlug)) return [];
    if (f.destination && !p.destinations.some((d) => d.code === f.destination)) return [];
    if (f.inStock && p.stock === 0) return [];
    if (f.fiveG && !p.networkType?.includes("5G")) return [];
    const haystack = `${p.name} ${p.categoryName} ${p.tagline} ${p.networkProvider ?? ""} ${p.destinations.map((d) => d.name).join(" ")}`.toLowerCase();
    if (!words.every((w) => haystack.includes(w))) return [];
    const variants = p.variants.filter(
      (v) =>
        (!f.data.length || f.data.includes(dataBucket(v.dataGb))) &&
        (!f.validity.length || f.validity.includes(validityBucket(v.validityDays))) &&
        (!f.maxPrice || v.price <= f.maxPrice),
    );
    return variants.length ? [{ ...p, variants }] : [];
  });
  const maxData = (p: Product) => Math.max(...p.variants.map((v) => v.dataGb ?? Infinity));
  const by: Record<ProductFilters["sort"], (a: Product, b: Product) => number> = {
    popular: (a, b) => Number(b.isFeatured) - Number(a.isFeatured) || a.sortOrder - b.sortOrder,
    "price-asc": (a, b) => fromPrice(a) - fromPrice(b),
    "price-desc": (a, b) => fromPrice(b) - fromPrice(a),
    data: (a, b) => (maxData(a) === maxData(b) ? fromPrice(a) - fromPrice(b) : maxData(b) - maxData(a)),
  };
  return matched.sort(by[f.sort]);
}
