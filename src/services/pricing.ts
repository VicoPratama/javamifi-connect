import "server-only";
import { usdToIdr } from "@/lib/external-api/fx";
import { db } from "@/lib/db";
import { totals, toIdr } from "@/lib/utils/money";
import { destinationLabel } from "@/lib/utils/product";
import { formatUsd } from "@/lib/utils";
import type { CartLine, Quote, QuoteLine } from "@/types";
import { catalogQueries } from "./catalog";

interface CouponRow {
  code: string;
  percentOff: number;
  minSubtotal: number;
}

/**
 * The only place a price is calculated. The browser sends variant ids and quantities;
 * names, prices, stock and discounts always come from the database.
 */
export async function quoteCart(cart: CartLine[], couponCode?: string | null): Promise<Quote> {
  const wanted = new Map<string, number>();
  for (const line of cart) wanted.set(line.variantId, Math.min(20, (wanted.get(line.variantId) ?? 0) + line.quantity));

  const code = couponCode?.trim().toUpperCase() || null;
  const [products, couponRows, fx] = await Promise.all([
    wanted.size ? db.anon((tx) => catalogQueries.productsByVariant(tx, [...wanted.keys()])) : [],
    code
      ? db.service((tx) =>
          tx.query<CouponRow>(
            `select code, percent_off::float8 as "percentOff", min_subtotal::float8 as "minSubtotal" from public.coupons
             where code = $1 and is_active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now())
               and (max_redemptions is null or redeemed_count < max_redemptions)`,
            [code],
          ),
        )
      : [],
    usdToIdr(),
  ]);

  const usedStock = new Map<string, number>();
  const removed: string[] = [];
  const lines: QuoteLine[] = [];
  for (const [variantId, quantity] of wanted) {
    const product = products.find((p) => p.variants.some((v) => v.id === variantId));
    const variant = product?.variants.find((v) => v.id === variantId);
    if (!product || !variant) {
      removed.push(variantId);
      continue;
    }
    const reserved = (usedStock.get(product.id) ?? 0) + quantity;
    usedStock.set(product.id, reserved);
    const issue =
      product.stock !== null && reserved > product.stock
        ? product.stock === 0 ? "Out of stock." : `Only ${product.stock} left in stock.`
        : null;
    lines.push({
      variantId, quantity, issue,
      productId: product.id, slug: product.slug, name: product.name,
      categorySlug: product.categorySlug, categoryName: product.categoryName,
      destination: destinationLabel(product), imageUrl: product.imageUrl,
      dataGb: variant.dataGb, validityDays: variant.validityDays,
      unitPrice: variant.price, lineTotal: totals([{ unitPrice: variant.price, quantity }]).total,
      activationSteps: product.activationSteps, siblings: product.variants,
    });
  }

  const base = totals(lines);
  const row = couponRows[0];
  const applied = Boolean(row && lines.length && base.subtotal >= row.minSubtotal);
  const final = applied ? totals(lines, row.percentOff) : base;
  const message = !row
    ? "This code is not valid or has expired."
    : applied
      ? `${row.percentOff}% off applied.`
      : `This code needs a subtotal of at least ${formatUsd(row.minSubtotal)}.`;

  return {
    lines, removed, ...final,
    coupon: code ? { code, percentOff: row?.percentOff ?? 0, applied, message } : null,
    charge: { amountIdr: toIdr(final.total, fx.rate), rate: fx.rate, source: fx.source },
  };
}
