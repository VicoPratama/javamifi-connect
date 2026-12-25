import "server-only";
import type { z } from "zod";
import type { Session } from "@/lib/auth";
import { db, json, type Tx } from "@/lib/db";
import { ApiError } from "@/lib/utils/api";
import type { bannerSchema, categorySchema, contentPatchSchema, destinationSchema, faqSchema, productSchema } from "@/lib/validation";
import type { FulfillmentStatus, PaymentStatus } from "@/types";
import { catalogQueries } from "./catalog";
import { contentQueries } from "./content";

/** All queries here run as the signed-in admin, so RLS is a second check behind requireAdmin(). */
const as = <T>(admin: Session, work: (tx: Tx) => Promise<T>) => db.user(admin.userId, work);

const iso = (d: Date | null) => d?.toISOString() ?? null;

/** Turns constraint violations into messages an editor can act on. */
async function writing<T>(work: Promise<T>, duplicate: string, inUse = "This record is still in use."): Promise<T> {
  try {
    return await work;
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "23505") throw new ApiError(409, "DUPLICATE", duplicate);
    if (code === "23503") throw new ApiError(409, "IN_USE", inUse);
    throw error;
  }
}
const found = <T>(row: T | undefined, name: string): T => {
  if (!row) throw new ApiError(404, "NOT_FOUND", `That ${name} no longer exists.`);
  return row;
};

// ── Dashboard
export async function dashboard(admin: Session, includeSample: boolean) {
  const scope = includeSample ? "true" : "not o.is_demo";
  return as(admin, async (tx) => {
    const [totals] = await tx.query<{ revenueMidtrans: number; revenueMock: number; orders: number; pending: number; sample: number; products: number; destinations: number; customers: number }>(`
      select
        coalesce((select sum(o.total) from public.orders o where o.payment_status = 'paid' and ${scope}
          and exists (select 1 from public.payments p where p.order_id = o.id and p.provider = 'midtrans' and p.status = 'paid')), 0)::float8 as "revenueMidtrans",
        coalesce((select sum(o.total) from public.orders o where o.payment_status = 'paid' and ${scope}
          and exists (select 1 from public.payments p where p.order_id = o.id and p.provider = 'mock' and p.status = 'paid')), 0)::float8 as "revenueMock",
        (select count(*)::int from public.orders o where ${scope}) as orders,
        (select count(*)::int from public.orders o where o.payment_status in ('pending', 'challenge') and ${scope}) as pending,
        (select count(distinct lower(o.customer_email))::int from public.orders o where ${scope}) as customers,
        (select count(*)::int from public.orders o where o.is_demo) as sample,
        (select count(*)::int from public.products where status = 'active') as products,
        (select count(*)::int from public.destinations where status = 'active') as destinations`);
    const sales = await tx.query<{ day: string; total: number; orders: number }>(`
      select to_char(d, 'YYYY-MM-DD') as day, coalesce(sum(o.total), 0)::float8 as total, count(o.id)::int as orders
      from generate_series((now() at time zone 'Asia/Jakarta')::date - 29, (now() at time zone 'Asia/Jakarta')::date, interval '1 day') d
      left join public.orders o on (o.paid_at at time zone 'Asia/Jakarta')::date = d::date and o.payment_status = 'paid' and ${scope}
      group by d order by d`);
    const categories = await tx.query<{ slug: string; name: string; total: number; units: number }>(`
      select c.slug, c.name, coalesce(sum(i.line_total) filter (where o.id is not null), 0)::float8 as total,
        coalesce(sum(i.quantity) filter (where o.id is not null), 0)::int as units
      from public.categories c left join public.order_items i on i.category_slug = c.slug
      left join public.orders o on o.id = i.order_id and o.payment_status = 'paid' and ${scope}
      group by c.slug, c.name, c.sort_order order by c.sort_order`);
    const statuses = await tx.query<{ status: PaymentStatus; count: number }>(
      `select o.payment_status as status, count(*)::int as count from public.orders o where ${scope} group by 1 order by 2 desc`);
    const topDestinations = await tx.query<{ name: string; total: number; orders: number }>(`
      select i.destination as name, sum(i.line_total)::float8 as total, count(distinct o.id)::int as orders
      from public.order_items i join public.orders o on o.id = i.order_id
      where o.payment_status = 'paid' and ${scope} group by 1 order by 2 desc limit 5`);
    const recent = await listOrdersTx(tx, { includeSample, limit: 6 });
    return { totals, sales, categories, statuses, topDestinations, recent: recent.rows };
  });
}

// ── Products
export const listProducts = (admin: Session) => as(admin, catalogQueries.products);
export const getProductById = async (admin: Session, id: string) => found((await as(admin, (tx) => catalogQueries.product(tx, "id", id))) ?? undefined, "product");

export async function saveProduct(admin: Session, input: z.infer<typeof productSchema>, id?: string) {
  return writing(as(admin, async (tx) => {
    const values = [
      input.categoryId, input.slug, input.name, input.tagline, input.description, input.imageUrl, input.badge, input.networkProvider,
      input.networkType, input.hotspot, json(input.features), json(input.activationSteps), json(input.supportedDevices), input.stock,
      input.status, input.isFeatured, input.sortOrder,
    ];
    const columns = ["category_id", "slug", "name", "tagline", "description", "image_url", "badge", "network_provider", "network_type",
      "hotspot", "features", "activation_steps", "supported_devices", "stock", "status", "is_featured", "sort_order"];
    const holders = columns.map((c, i) => (["features", "activation_steps", "supported_devices"].includes(c) ? `$${i + 1}::text::jsonb` : `$${i + 1}`));
    const [row] = await tx.query<{ id: string }>(
      id
        ? `update public.products set ${columns.map((c, i) => `${c} = ${holders[i]}`).join(", ")} where id = $${columns.length + 1} returning id`
        : `insert into public.products (${columns.join(", ")}) values (${holders.join(", ")}) returning id`,
      id ? [...values, id] : values,
    );
    const productId = found(row, "product").id;

    await tx.query("delete from public.product_destinations where product_id = $1", [productId]);
    const linked = await tx.query(
      `insert into public.product_destinations (product_id, destination_id, is_primary)
       select $1, d.id, d.code = $3 from public.destinations d where d.code = any(string_to_array($2, ',')) returning destination_id`,
      [productId, input.destinationCodes.join(","), input.destinationCodes[0]],
    );
    if (linked.length !== new Set(input.destinationCodes).size) throw new ApiError(422, "VALIDATION_FAILED", "One of the destinations no longer exists.", { destinationCodes: "Choose existing destinations." });

    // Keep variant ids stable so carts and order history stay linked.
    const keep = input.variants.flatMap((v) => v.id ?? []);
    await tx.query("delete from public.product_variants where product_id = $1 and not (id = any(string_to_array($2, ',')::uuid[]))", [productId, keep.join(",")]);
    // Park kept rows on temporary validity values first: swapping two options would otherwise break the unique key mid-update.
    const defaultIndex = Math.max(0, input.variants.findIndex((v) => v.isDefault));
    const existing = input.variants.filter((v) => v.id);
    if (existing.length > 1) {
      await tx.query(
        `update public.product_variants v set data_gb = 90000 + r.n from (select id, row_number() over () as n from public.product_variants where product_id = $1) r where v.id = r.id`,
        [productId],
      );
    }
    for (const [index, v] of input.variants.entries()) {
      const params = [productId, v.dataGb, v.validityDays, v.price, index === defaultIndex];
      if (v.id) {
        const updated = await tx.query(
          "update public.product_variants set data_gb = $2, validity_days = $3, price = $4, is_default = $5 where id = $6 and product_id = $1 returning id", [...params, v.id]);
        found(updated[0], "plan option");
      } else {
        await tx.query("insert into public.product_variants (product_id, data_gb, validity_days, price, is_default) values ($1, $2, $3, $4, $5)", params);
      }
    }
    return { id: productId };
  }), "A product with this slug already exists.");
}
export async function removeProduct(admin: Session, id: string) {
  found((await as(admin, (tx) => tx.query("delete from public.products where id = $1 returning id", [id])))[0], "product");
}

// ── Destinations
export const listDestinations = (admin: Session) => as(admin, catalogQueries.destinations);
export async function saveDestination(admin: Session, d: z.infer<typeof destinationSchema>, id?: string) {
  const entries: [string, unknown][] = [
    ["code", d.code], ["iso_numeric", d.isoNumeric], ["name", d.name], ["region", d.region], ["capital", d.capital], ["currency_code", d.currencyCode],
    ["headline", d.headline], ["description", d.description], ["cities", json(d.cities)], ["image_url", d.imageUrl],
    ["network_provider", d.networkProvider], ["network_type", d.networkType], ["latitude", d.latitude], ["longitude", d.longitude],
    ["is_featured", d.isFeatured], ["is_popular", d.isPopular], ["status", d.status], ["sort_order", d.sortOrder],
  ];
  return writing(save(admin, "destinations", entries, "destination", id, ["cities"]), "A destination with this code already exists.");
}
export async function removeDestination(admin: Session, id: string) {
  await as(admin, async (tx) => {
    const [orphan] = await tx.query<{ name: string }>(
      `select p.name from public.products p join public.product_destinations pd on pd.product_id = p.id and pd.destination_id = $1
       where not exists (select 1 from public.product_destinations o where o.product_id = p.id and o.destination_id <> $1) limit 1`, [id]);
    if (orphan) throw new ApiError(409, "IN_USE", `${orphan.name} is sold only for this destination. Delete or reassign it first, or set the destination to draft.`);
    found((await tx.query("delete from public.destinations where id = $1 returning id", [id]))[0], "destination");
  });
}

// ── Simple records
async function save(admin: Session, table: string, entries: [string, unknown][], label: string, id?: string, jsonColumns: string[] = []) {
  const holders = entries.map(([c], i) => (jsonColumns.includes(c) ? `$${i + 1}::text::jsonb` : `$${i + 1}`));
  const values = entries.map(([, v]) => v);
  const [row] = await as(admin, (tx) =>
    tx.query<{ id: string }>(
      id
        ? `update public.${table} set ${entries.map(([c], i) => `${c} = ${holders[i]}`).join(", ")} where id = $${entries.length + 1} returning id`
        : `insert into public.${table} (${entries.map(([c]) => c).join(", ")}) values (${holders.join(", ")}) returning id`,
      id ? [...values, id] : values,
    ));
  return found(row, label);
}
async function remove(admin: Session, table: "categories" | "faqs" | "banners", label: string, id: string) {
  found((await as(admin, (tx) => tx.query(`delete from public.${table} where id = $1 returning id`, [id])))[0], label);
}

export const listCategories = (admin: Session) => as(admin, catalogQueries.categories);
export const saveCategory = (admin: Session, c: z.infer<typeof categorySchema>, id?: string) =>
  writing(save(admin, "categories", [["name", c.name], ["slug", c.slug], ["description", c.description], ["is_physical", c.isPhysical], ["is_active", c.isActive], ["sort_order", c.sortOrder]], "category", id), "A category with this slug already exists.");
export const removeCategory = (admin: Session, id: string) =>
  writing(remove(admin, "categories", "category", id), "", "Products still use this category. Move them first, or deactivate the category.");

export const saveFaq = (admin: Session, f: z.infer<typeof faqSchema>, id?: string) =>
  save(admin, "faqs", [["question", f.question], ["answer", f.answer], ["topic", f.topic], ["is_active", f.isActive], ["sort_order", f.sortOrder]], "FAQ", id);
export const removeFaq = (admin: Session, id: string) => remove(admin, "faqs", "FAQ", id);
export const saveBanner = (admin: Session, b: z.infer<typeof bannerSchema>, id?: string) =>
  save(admin, "banners", [["title", b.title], ["body", b.body], ["cta_label", b.ctaLabel], ["cta_href", b.ctaHref], ["coupon_code", b.couponCode], ["is_active", b.isActive], ["sort_order", b.sortOrder]], "banner", id);
export const removeBanner = (admin: Session, id: string) => remove(admin, "banners", "banner", id);

// ── Content
export const getContent = (admin: Session) =>
  as(admin, async (tx) => ({
    site: await contentQueries.site(tx), faqs: await contentQueries.faqs(tx), banners: await contentQueries.banners(tx),
    destinations: (await catalogQueries.destinations(tx)).map((d) => ({ id: d.id, name: d.name, code: d.code, isFeatured: d.isFeatured, status: d.status })),
    products: (await catalogQueries.products(tx)).map((p) => ({ id: p.id, name: p.name, isFeatured: p.isFeatured, status: p.status })),
  }));
export async function updateContent(admin: Session, patch: z.infer<typeof contentPatchSchema>) {
  await as(admin, async (tx) => {
    for (const key of ["hero", "footer", "testimonials"] as const) {
      if (patch[key] === undefined) continue;
      await tx.query("insert into public.site_content (key, value) values ($1, $2::text::jsonb) on conflict (key) do update set value = excluded.value", [key, json(patch[key])]);
    }
    for (const [table, ids] of [["destinations", patch.featuredDestinationIds], ["products", patch.featuredProductIds]] as const) {
      if (ids) await tx.query(`update public.${table} set is_featured = (id = any(string_to_array($1, ',')::uuid[])) where is_featured <> (id = any(string_to_array($1, ',')::uuid[]))`, [ids.join(",")]);
    }
  });
}

// ── Orders
export interface OrderRow {
  id: string; reference: string; customerName: string; customerEmail: string; destination: string; total: number;
  paymentStatus: PaymentStatus; fulfillmentStatus: FulfillmentStatus; isDemo: boolean; createdAt: string; itemCount: number;
}
export interface OrderFilter { search?: string; payment?: string; fulfillment?: string; includeSample?: boolean; limit?: number; offset?: number }

async function listOrdersTx(tx: Tx, f: OrderFilter): Promise<{ rows: OrderRow[]; total: number }> {
  const rows = await tx.query<Omit<OrderRow, "createdAt"> & { createdAt: Date; full: number }>(
    `select o.id, o.reference, o.customer_name as "customerName", o.customer_email as "customerEmail", o.destination, o.total::float8 as total,
       o.payment_status as "paymentStatus", o.fulfillment_status as "fulfillmentStatus", o.is_demo as "isDemo", o.created_at as "createdAt",
       (select coalesce(sum(quantity), 0)::int from public.order_items i where i.order_id = o.id) as "itemCount", (count(*) over ())::int as full
     from public.orders o
     where ($1 = '' or strpos(lower(o.reference || ' ' || o.customer_name || ' ' || o.customer_email), lower($1)) > 0)
       and ($2 = '' or o.payment_status = $2) and ($3 = '' or o.fulfillment_status = $3) and ($4::boolean or not o.is_demo)
     order by o.created_at desc limit $5::int offset $6::int`,
    [f.search ?? "", f.payment ?? "", f.fulfillment ?? "", f.includeSample ?? true, f.limit ?? 20, f.offset ?? 0],
  );
  return { rows: rows.map((r) => ({ ...r, full: undefined, createdAt: r.createdAt.toISOString() })), total: rows[0]?.full ?? 0 };
}
export const listOrders = (admin: Session, filter: OrderFilter) => as(admin, (tx) => listOrdersTx(tx, filter));

export const countSampleOrders = (admin: Session) =>
  as(admin, async (tx) => (await tx.query<{ n: number }>("select count(*)::int as n from public.orders where is_demo"))[0].n);

export async function getOrder(admin: Session, id: string) {
  return as(admin, async (tx) => {
    const [order] = await tx.query<Omit<OrderRow, "createdAt"> & { createdAt: Date; paidAt: Date | null; customerPhone: string; travelDate: string | null; subtotal: number; discount: number; couponCode: string | null; paymentMethod: string }>(
      `select id, reference, customer_name as "customerName", customer_email as "customerEmail", customer_phone as "customerPhone", destination,
         travel_date::text as "travelDate", subtotal::float8 as subtotal, discount::float8 as discount, total::float8 as total, coupon_code as "couponCode",
         payment_method as "paymentMethod", payment_status as "paymentStatus", fulfillment_status as "fulfillmentStatus", is_demo as "isDemo",
         created_at as "createdAt", paid_at as "paidAt", 0 as "itemCount" from public.orders where id = $1`, [id]);
    const row = found(order, "order");
    const items = await tx.query<{ id: string; name: string; categorySlug: string; destination: string; dataGb: number | null; validityDays: number; unitPrice: number; quantity: number; lineTotal: number }>(
      `select id, product_name as name, category_slug as "categorySlug", destination, data_gb::float8 as "dataGb", validity_days as "validityDays",
         unit_price::float8 as "unitPrice", quantity, line_total::float8 as "lineTotal" from public.order_items where order_id = $1 order by created_at`, [id]);
    const payments = await tx.query<PaymentRecord>(`${PAYMENT_SQL} where p.order_id = $1 order by p.created_at desc`, [id]);
    const events = await tx.query<{ id: string; type: string; message: string; createdAt: Date }>(
      `select id, type, message, created_at as "createdAt" from public.order_events where order_id = $1 order by created_at`, [id]);
    return {
      ...row, createdAt: row.createdAt.toISOString(), paidAt: iso(row.paidAt), items, payments: payments.map(paymentOut),
      events: events.map((e) => ({ ...e, createdAt: e.createdAt.toISOString() })),
    };
  });
}

export async function updateFulfillment(admin: Session, id: string, status: FulfillmentStatus) {
  await as(admin, async (tx) => {
    const [order] = await tx.query<{ payment: PaymentStatus }>("select payment_status as payment from public.orders where id = $1", [id]);
    const { payment } = found(order, "order");
    if (!["unfulfilled", "cancelled"].includes(status) && !["paid", "refunded"].includes(payment)) {
      throw new ApiError(409, "PAYMENT_REQUIRED", `Payment is ${payment}. Only paid orders can move to ${status}.`);
    }
    await tx.query("update public.orders set fulfillment_status = $2 where id = $1", [id, status]);
  });
}

/** Removes seeded sample orders. Real orders cannot be deleted from the CMS. */
export async function removeSampleOrders() {
  return (await db.service((tx) => tx.query("delete from public.orders where is_demo returning id"))).length;
}

// ── Payments
interface PaymentRecord {
  id: string; orderId: string; orderReference: string; provider: "midtrans" | "mock"; transactionRef: string; providerTransactionId: string | null;
  amount: number; chargeAmount: number; fxRate: number; fxSource: string; status: PaymentStatus; paymentType: string | null; isDemo: boolean; createdAt: Date; paidAt: Date | null;
}
const PAYMENT_SQL = `
  select p.id, p.order_id as "orderId", o.reference as "orderReference", p.provider, p.transaction_ref as "transactionRef",
    p.provider_transaction_id as "providerTransactionId", p.amount::float8 as amount, p.charge_amount::float8 as "chargeAmount",
    p.fx_rate::float8 as "fxRate", p.fx_source as "fxSource", p.status, p.payment_type as "paymentType", o.is_demo as "isDemo",
    p.created_at as "createdAt", p.paid_at as "paidAt"
  from public.payments p join public.orders o on o.id = p.order_id`;
const paymentOut = (p: PaymentRecord) => ({ ...p, createdAt: p.createdAt.toISOString(), paidAt: iso(p.paidAt) });

export const listPayments = (admin: Session, f: { status?: string; provider?: string; search?: string }) =>
  as(admin, async (tx) => {
    const payments = await tx.query<PaymentRecord>(
      `${PAYMENT_SQL} where ($1 = '' or p.status = $1) and ($2 = '' or p.provider = $2)
         and ($3 = '' or strpos(lower(p.transaction_ref), lower($3)) > 0) order by p.created_at desc limit 100`,
      [f.status ?? "", f.provider ?? "", f.search ?? ""]);
    const events = await tx.query<{ id: string; provider: string; transactionRef: string; transactionStatus: string; source: string; outcome: string; detail: string | null; createdAt: Date }>(
      `select id, provider, transaction_ref as "transactionRef", transaction_status as "transactionStatus", source, outcome, detail, created_at as "createdAt"
       from public.payment_events order by created_at desc limit 40`);
    return { payments: payments.map(paymentOut), events: events.map((e) => ({ ...e, createdAt: e.createdAt.toISOString() })) };
  });

// ── Automation
export const listAutomationEvents = (admin: Session) =>
  as(admin, async (tx) => {
    const rows = await tx.query<{ id: string; type: string; orderReference: string; status: "pending" | "success" | "failed" | "skipped"; attempts: number; responseCode: number | null; executionId: string | null; error: string | null; result: unknown; executedAt: Date | null; createdAt: Date }>(
      `select id, event_type as type, order_reference as "orderReference", status, attempts, response_code as "responseCode", execution_id as "executionId",
         error, result, executed_at as "executedAt", created_at as "createdAt" from public.automation_events order by created_at desc limit 100`);
    return rows.map((r) => ({ ...r, executedAt: iso(r.executedAt), createdAt: r.createdAt.toISOString() }));
  });
