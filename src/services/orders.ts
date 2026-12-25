import "server-only";
import { randomInt, randomUUID } from "node:crypto";
import { after } from "next/server";
import type { z } from "zod";
import { modes } from "@/config/env";
import { db, json } from "@/lib/db";
import { ApiError } from "@/lib/utils/api";
import type { orderSchema } from "@/lib/validation";
import type { TrackedOrder } from "@/types";
import { emitAutomation } from "./automation";
import { quoteCart } from "./pricing";

const ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ"; // no look-alike characters

/** ~39 bits of randomness, so references cannot be enumerated. */
export function createReference(year = new Date().getFullYear()) {
  return `JM-${year}-${Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")}`;
}

export async function placeOrder(input: z.infer<typeof orderSchema>, userId: string | null) {
  const quote = await quoteCart(input.lines, input.coupon);
  if (quote.removed.length) throw new ApiError(409, "ITEM_UNAVAILABLE", "An item in your cart is no longer available. Review your cart.");
  const blocked = quote.lines.find((l) => l.issue);
  if (blocked) throw new ApiError(409, "OUT_OF_STOCK", `${blocked.name}: ${blocked.issue}`);
  if (input.coupon && !quote.coupon?.applied) throw new ApiError(409, "COUPON_INVALID", quote.coupon?.message ?? "This code is not valid.");
  if (Math.abs(quote.total - input.expectedTotal) >= 0.005) {
    throw new ApiError(409, "PRICE_CHANGED", "Prices changed while you were checking out. Review the new total and try again.");
  }

  const reference = createReference();
  const payload = {
    reference, idempotency_key: input.idempotencyKey, user_id: userId,
    customer_name: input.name, customer_email: input.email, customer_phone: input.phone,
    destination: input.destination, travel_date: input.travelDate, payment_method: input.paymentMethod,
    subtotal: quote.subtotal, discount: quote.discount, total: quote.total, coupon_code: quote.coupon?.code ?? null,
    provider: modes.payment, transaction_ref: `${reference}-${randomUUID().slice(0, 8)}`,
    charge_amount: quote.charge.amountIdr, fx_rate: quote.charge.rate, fx_source: quote.charge.source,
    items: quote.lines.map((l) => ({
      product_id: l.productId, variant_id: l.variantId, product_name: l.name, category_slug: l.categorySlug, destination: l.destination,
      image_url: l.imageUrl, data_gb: l.dataGb, validity_days: l.validityDays, unit_price: l.unitPrice, quantity: l.quantity,
      activation_steps: l.activationSteps,
    })),
  };

  let created: { order_id: string; reference: string; access_token: string; replayed: boolean };
  try {
    [{ created }] = await db.service((tx) => tx.query<{ created: typeof created }>("select public.create_order($1::text::jsonb) as created", [json(payload)]));
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("OUT_OF_STOCK")) throw new ApiError(409, "OUT_OF_STOCK", `${message.split("OUT_OF_STOCK:")[1] ?? "An item"} just sold out.`);
    if (message.includes("COUPON_UNAVAILABLE")) throw new ApiError(409, "COUPON_INVALID", "This code has reached its limit.");
    throw error;
  }
  // Runs after the response so a slow n8n instance never delays checkout.
  if (!created.replayed) after(() => emitAutomation("order.created", created.order_id));
  return { reference: created.reference, token: created.access_token };
}

const TRACKED_SQL = `
  select o.reference, o.customer_name as "customerName", o.created_at as "createdAt", o.paid_at as "paidAt",
    o.travel_date::text as "travelDate", o.destination, o.subtotal::float8 as subtotal, o.discount::float8 as discount,
    o.total::float8 as total, o.coupon_code as "couponCode", o.payment_status as "paymentStatus",
    o.fulfillment_status as "fulfillmentStatus", o.is_demo as "isDemo",
    (select jsonb_build_object('provider', p.provider, 'type', p.payment_type, 'chargeAmount', p.charge_amount)
       from public.payments p where p.order_id = o.id order by p.created_at desc limit 1) as payment,
    coalesce((select jsonb_agg(jsonb_build_object('name', i.product_name, 'categorySlug', i.category_slug, 'destination', i.destination,
        'dataGb', i.data_gb, 'validityDays', i.validity_days, 'quantity', i.quantity, 'lineTotal', i.line_total,
        'activationSteps', i.activation_steps) order by i.created_at)
      from public.order_items i where i.order_id = o.id), '[]') as items,
    coalesce((select jsonb_agg(jsonb_build_object('type', e.type, 'message', e.message, 'createdAt', e.created_at) order by e.created_at)
      from public.order_events e where e.order_id = o.id), '[]') as events
  from public.orders o`;

type Row = Omit<TrackedOrder, "createdAt" | "paidAt"> & { createdAt: Date; paidAt: Date | null };
const serialise = (r: Row): TrackedOrder => ({ ...r, createdAt: r.createdAt.toISOString(), paidAt: r.paidAt?.toISOString() ?? null });

/** Requires reference AND email. The caller gets the same answer for "wrong email" and "no such order". */
export async function trackOrder(reference: string, email: string): Promise<TrackedOrder> {
  const [row] = await db.service((tx) =>
    tx.query<Row>(`${TRACKED_SQL} where o.reference = $1 and lower(o.customer_email) = $2`, [reference, email.toLowerCase()]));
  if (!row) throw new ApiError(404, "ORDER_NOT_FOUND", "No order matches that reference and email. Check both and try again.");
  return serialise(row);
}

/** Access for the person who just checked out, by unguessable token. */
export async function orderByToken(reference: string, token: string): Promise<(TrackedOrder & { email: string }) | null> {
  const [row] = await db.service((tx) =>
    tx.query<Row & { email: string }>(`${TRACKED_SQL.replace("select o.reference,", "select o.reference, o.customer_email as email,")} where o.reference = $1 and o.access_token = $2`, [reference, token]));
  return row ? { ...serialise(row), email: row.email } : null;
}

/** Order history for a signed-in customer. RLS limits the rows; the filter keeps admins from seeing everyone here. */
export async function ordersForUser(userId: string) {
  const rows = await db.user(userId, (tx) =>
    tx.query<{ reference: string; createdAt: Date; total: number; paymentStatus: TrackedOrder["paymentStatus"]; fulfillmentStatus: TrackedOrder["fulfillmentStatus"]; items: string }>(
      `select o.reference, o.created_at as "createdAt", o.total::float8 as total, o.payment_status as "paymentStatus",
         o.fulfillment_status as "fulfillmentStatus",
         (select string_agg(i.product_name, ', ') from public.order_items i where i.order_id = o.id) as items
       from public.orders o where o.user_id = $1 order by o.created_at desc limit 50`, [userId]));
  return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
}
