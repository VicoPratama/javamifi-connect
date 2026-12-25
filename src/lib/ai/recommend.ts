import type { Product, Variant } from "@/types";
import type { Requirements } from "@/lib/validation";
import { formatData, formatDays, formatUsd, plural } from "@/lib/utils";
import { estimateTrip } from "./usage";

export interface Recommendation {
  productId: string;
  variantId: string;
  slug: string;
  name: string;
  categoryName: string;
  imageUrl: string;
  dataGb: number | null;
  validityDays: number;
  /** Units needed for the whole group. */
  quantity: number;
  price: number;
  total: number;
  label: string;
  reason: string;
}

/** Cheapest option that covers the trip, else the closest one below it. */
function pickVariant(product: Product, needGb: number, days: number): { variant: Variant; covers: boolean } | null {
  const lasting = product.variants.filter((v) => v.validityDays >= days);
  const fits = lasting.filter((v) => v.dataGb === null || v.dataGb >= needGb).sort((a, b) => a.price - b.price);
  if (fits[0]) return { variant: fits[0], covers: true };
  const closest = [...(lasting.length ? lasting : product.variants)].sort(
    (a, b) => (b.dataGb ?? Infinity) - (a.dataGb ?? Infinity) || b.validityDays - a.validityDays,
  )[0];
  return closest ? { variant: closest, covers: false } : null;
}

/** Ranks real catalogue options for a trip. No product, price or stock is ever made up here. */
export function recommend(products: Product[], req: Requirements, limit = 3): Recommendation[] {
  if (!req.destinationCode) return [];
  const travelers = req.travelers ?? 1;
  const days = req.days ?? 7;
  const total = estimateTrip(req);
  const perPerson = req.dataGb ?? total / travelers;

  const scored = products
    .filter((p) => p.status === "active" && p.stock !== 0 && p.destinations.some((d) => d.code === req.destinationCode))
    .flatMap((product) => {
      const shared = product.categorySlug === "pocket-wifi";
      const quantity = shared ? Math.ceil(travelers / 5) : travelers;
      if (product.stock !== null && product.stock < quantity) return [];
      const pick = pickVariant(product, shared ? total : perPerson, days);
      if (!pick) return [];
      const cost = Math.round(pick.variant.price * quantity * 100) / 100;
      let score = pick.covers ? 100 : 40;
      score -= Math.min(60, cost * 0.6); // value for money for the whole group
      if (shared) score += travelers >= 3 ? 25 : req.usage.includes("work") ? 0 : -15;
      if (product.categorySlug === "esim") score += travelers <= 2 ? 15 : 0;
      if (product.destinations.length === 1) score += 6;
      if (req.budgetUsd && cost > req.budgetUsd) score -= 50;
      return [{ product, ...pick, quantity, cost, shared, score }];
    })
    .sort((a, b) => b.score - a.score || a.cost - b.cost);

  return scored.slice(0, limit).map(({ product, variant, covers, quantity, cost, shared }, index) => {
    const parts = [
      covers
        ? `${formatData(variant.dataGb)} covers your estimated ${shared ? total : Math.round(perPerson * 10) / 10} GB${shared || travelers === 1 ? "" : " per person"} for ${formatDays(days)}.`
        : variant.validityDays < days
          ? `Its longest option is ${formatDays(variant.validityDays)}, shorter than your ${formatDays(days)}. You would need a second plan.`
          : `${formatData(variant.dataGb)} is the largest option here and sits below your estimate, so use WiFi for heavy downloads.`,
      shared
        ? `One device connects up to 5 people${quantity > 1 ? `, so you need ${quantity}` : ""}.`
        : quantity > 1 ? `Priced for ${plural(quantity, "traveler")}, one plan each.` : product.categorySlug === "esim" ? "Installs from a QR code before you fly." : "Works in phones without eSIM.",
    ];
    if (req.budgetUsd) parts.push(cost <= req.budgetUsd ? `Within your ${formatUsd(req.budgetUsd)} budget.` : `Above your ${formatUsd(req.budgetUsd)} budget.`);
    return {
      productId: product.id, variantId: variant.id, slug: product.slug, name: product.name, categoryName: product.categoryName,
      imageUrl: product.imageUrl, dataGb: variant.dataGb, validityDays: variant.validityDays, quantity, price: variant.price, total: cost,
      label: index === 0 ? "Top match" : shared ? "Best for sharing" : "Alternative", reason: parts.join(" "),
    };
  });
}
