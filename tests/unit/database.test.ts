import type { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { freshDatabase } from "../helpers/pglite";

let pg: PGlite;
const customer = randomUUID(), admin = randomUUID();
beforeAll(async () => {
  pg = await freshDatabase();
  await pg.query("insert into auth.users (id, email, encrypted_password) values ($1, 'c@example.com', 'x'), ($2, 'a@example.com', 'x')", [customer, admin]);
  await pg.query("update public.profiles set role = 'admin' where id = $1", [admin]);
});
afterAll(() => pg.close());

const one = async <T,>(sql: string, params: unknown[] = []) => (await pg.query<T>(sql, params as never[])).rows[0];
/** Runs a statement with the same role switch the application uses. */
const as = (role: "anon" | "authenticated", user: string | null, sql: string) =>
  pg.transaction(async (tx) => {
    if (user) await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: user, role })]);
    await tx.query(`set local role ${role}`);
    return (await tx.query<Record<string, unknown>>(sql)).rows;
  });

async function order(over: Record<string, unknown> = {}, quantity = 1) {
  const p = await one<{ id: string; variant: string }>("select p.id, v.id as variant from public.products p join public.product_variants v on v.product_id = p.id and v.is_default where p.slug = 'japan-pocket-wifi'");
  const ref = `JM-T-${randomUUID().slice(0, 8).toUpperCase()}`;
  const payload = { reference: ref, idempotency_key: randomUUID(), user_id: customer, customer_name: "C", customer_email: "c@example.com", customer_phone: "+620000000", destination: "Japan", travel_date: null,
    payment_method: "card", subtotal: 616000, discount: 0, total: 616000, coupon_code: null, provider: "midtrans", transaction_ref: `${ref}-1`, charge_amount: 616000, fx_rate: 1, fx_source: "test",
    items: [{ product_id: p.id, variant_id: p.variant, product_name: "Japan Pocket WiFi", category_slug: "pocket-wifi", destination: "Japan", image_url: "/x", data_gb: null, validity_days: 7, unit_price: 616000, quantity, activation_steps: [] }], ...over };
  const { r } = await one<{ r: { order_id: string; replayed: boolean } }>("select public.create_order($1::text::jsonb) as r", [JSON.stringify(payload)]);
  return { ...r, payload };
}
const pay = async (ref: string, status: string) => (await one<{ r: { outcome: string; status: string } }>("select public.apply_payment_status($1, $2, 'qris', 'txn') as r", [ref, status])).r;
const stock = async () => (await one<{ stock: number }>("select stock from public.products where slug = 'japan-pocket-wifi'")).stock;

describe("orders", () => {
  it("creates one order per idempotency key", async () => {
    const first = await order();
    const again = await order({ idempotency_key: first.payload.idempotency_key, reference: "JM-OTHER", transaction_ref: "other" });
    expect(again).toMatchObject({ replayed: true, order_id: first.order_id });
  });
  it("reserves stock and returns it when payment expires", async () => {
    const before = await stock();
    const o = await order({}, 2);
    expect(await stock()).toBe(before - 2);
    await pay(o.payload.transaction_ref as string, "expired");
    expect(await stock()).toBe(before);
  });
  it("refuses to oversell and leaves nothing behind", async () => {
    const before = await stock();
    await expect(order({ reference: "JM-OVERSELL" }, 9999)).rejects.toThrow(/OUT_OF_STOCK/);
    expect(await stock()).toBe(before);
    expect(await one("select 1 from public.orders where reference = 'JM-OVERSELL'")).toBeUndefined();
  });
});

describe("payment status", () => {
  it("applies a settlement once", async () => {
    const o = await order();
    const ref = o.payload.transaction_ref as string;
    expect(await pay(ref, "paid")).toMatchObject({ outcome: "applied" });
    expect(await pay(ref, "paid")).toMatchObject({ outcome: "duplicate" });
    expect(await one("select payment_status p, fulfillment_status f from public.orders where id = $1", [o.order_id])).toEqual({ p: "paid", f: "processing" });
    expect((await one<{ n: number }>("select count(*)::int n from public.order_events where order_id = $1 and type = 'payment.paid'", [o.order_id])).n).toBe(1);
  });
  it("ignores a late pending or expire after settlement", async () => {
    const ref = (await order()).payload.transaction_ref as string;
    await pay(ref, "paid");
    expect(await pay(ref, "pending")).toMatchObject({ outcome: "ignored", status: "paid" });
    expect(await pay(ref, "expired")).toMatchObject({ outcome: "ignored", status: "paid" });
  });
  it("lets a declined payment succeed later", async () => {
    const ref = (await order()).payload.transaction_ref as string;
    await pay(ref, "failed");
    expect(await pay(ref, "paid")).toMatchObject({ outcome: "applied", status: "paid" });
  });
});

describe("row level security", () => {
  it("hides drafts and private tables from visitors", async () => {
    await pg.query("update public.products set status = 'draft' where slug = 'singapore-travel-esim'");
    expect(await as("anon", null, "select 1 from public.products where slug = 'singapore-travel-esim'")).toHaveLength(0);
    for (const table of ["orders", "payments", "profiles", "coupons", "automation_events"]) await expect(as("anon", null, `select * from public.${table}`)).rejects.toThrow(/permission denied/);
    await expect(as("anon", null, "update public.products set name = 'x'")).rejects.toThrow(/permission denied/);
  });
  it("shows customers their own orders only", async () => {
    await order(); await order({ user_id: null });
    const rows = await as("authenticated", customer, "select user_id from public.orders");
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.user_id === customer)).toBe(true);
    expect(await as("authenticated", customer, "select 1 from public.payments")).toHaveLength(0);
  });
  it("stops customers from editing the catalogue or promoting themselves", async () => {
    expect(await as("authenticated", customer, "update public.products set name = 'x' returning id")).toHaveLength(0);
    await expect(as("authenticated", customer, "update public.profiles set role = 'admin'")).rejects.toThrow(/permission denied/);
  });
  it("lets admins manage products and fulfilment, never payment status", async () => {
    expect((await as("authenticated", admin, "update public.products set badge = 'New' where slug = 'japan-travel-esim' returning id")).length).toBe(1);
    expect((await as("authenticated", admin, "update public.orders set fulfillment_status = 'ready' where payment_status = 'paid' returning id")).length).toBeGreaterThan(0);
    await expect(as("authenticated", admin, "update public.orders set payment_status = 'paid'")).rejects.toThrow(/permission denied/);
  });
  it("keeps server functions out of reach of client roles", async () => {
    await expect(as("authenticated", customer, "select public.apply_payment_status('x', 'paid', null, null)")).rejects.toThrow(/permission denied/);
    await expect(as("anon", null, "select public.create_order('{}')")).rejects.toThrow(/permission denied/);
  });
});

it("limits repeated attempts", async () => {
  const hits = [];
  for (let i = 0; i < 4; i++) hits.push((await one<{ ok: boolean }>("select public.hit_rate_limit('t', 3, 3600) ok")).ok);
  expect(hits).toEqual([true, true, true, false]);
});
