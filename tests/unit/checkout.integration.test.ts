/**
 * Runs the real order, payment and automation services over the PostgreSQL wire protocol with the
 * same postgres.js driver used for Supabase. Midtrans and n8n are local HTTP stubs: this checks our
 * requests and our handling of replies, not the providers themselves.
 */
import type { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { createHash, randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { freshDatabase } from "../helpers/pglite";

const KEY = "unit-test-server-key";
const jobs: Promise<unknown>[] = [];
vi.mock("next/server", async (original) => ({ ...(await original<object>()), after: (job: () => Promise<unknown>) => { jobs.push(job()); } }));

let pg: PGlite, server: PGLiteSocketServer;
let orders: typeof import("@/services/orders"), payments: typeof import("@/services/payments"), automation: typeof import("@/services/automation");
const calls: { url: string; init: RequestInit }[] = [];
let n8n: (attempt: number) => Response | Error;
let attempts = 0;

beforeAll(async () => {
  pg = await freshDatabase();
  const port = 55433;
  server = new PGLiteSocketServer({ db: pg, port, host: "127.0.0.1", maxConnections: 20 });
  await server.start();
  Object.assign(process.env, { DATABASE_URL: `postgres://postgres:postgres@127.0.0.1:${port}/postgres`, MIDTRANS_SERVER_KEY: KEY, N8N_WEBHOOK_URL: "http://n8n.test/webhook", N8N_WEBHOOK_SECRET: "unit-secret", APP_URL: "http://localhost:3000" });
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    calls.push({ url: String(url), init });
    if (String(url).includes("midtrans")) return Response.json({ token: "snap-token", redirect_url: "https://app.sandbox.midtrans.com/snap/v4/redirection/snap-token" }, { status: 201 });
    if (String(url).startsWith("http://n8n.test")) { const r = n8n(++attempts); if (r instanceof Error) throw r; return r; }
    throw new Error("offline");
  });
  n8n = () => Response.json({ ok: true, executionId: "42" });
  [orders, payments, automation] = await Promise.all([import("@/services/orders"), import("@/services/payments"), import("@/services/automation")]);
});
afterAll(async () => { vi.unstubAllGlobals(); await server.stop(); await pg.close(); });

async function place() {
  const { rows: [v] } = await pg.query<{ id: string }>("select v.id from public.product_variants v join public.products p on p.id = v.product_id where p.slug = 'japan-travel-esim' and v.is_default");
  const input = { name: "Test Traveler", email: "t@example.com", phone: "+6281234567890", destination: "Japan", travelDate: null, paymentMethod: "card" as const, lines: [{ variantId: v.id, quantity: 1 }], coupon: "FLYJAVA15", expectedTotal: 244_800, idempotencyKey: randomUUID() };
  return { input, ...(await orders.placeOrder(input, null)) };
}
const notify = (ref: string, amount: string, status = "settlement") => ({ order_id: ref, status_code: "200", gross_amount: amount, transaction_status: status, transaction_id: "mt-1", payment_type: "qris", signature_key: createHash("sha512").update(`${ref}200${amount}${KEY}`).digest("hex") });
const paymentOf = async (reference: string) => (await pg.query<{ ref: string; amount: string; status: string }>("select p.transaction_ref ref, p.charge_amount::text amount, p.status from public.payments p join public.orders o on o.id = p.order_id where o.reference = $1", [reference])).rows[0];
const eventOf = async (reference: string, type: string) => (await pg.query<{ id: string; status: string; attempts: number; error: string; execution_id: string }>("select id, status, attempts, error, execution_id from public.automation_events where order_reference = $1 and event_type = $2", [reference, type])).rows[0];

it("rejects a total that differs from the database price", async () => {
  const { input } = await place();
  await expect(orders.placeOrder({ ...input, idempotencyKey: randomUUID(), expectedTotal: 1 }, null)).rejects.toMatchObject({ code: "PRICE_CHANGED" });
});

it("pays an order through a signed notification and informs n8n once", async () => {
  const { reference, token } = await place();
  expect(await payments.startPayment(reference, token)).toMatchObject({ mode: "midtrans", snapToken: "snap-token" });
  const snap = calls.find((c) => c.url.includes("/snap/v1/transactions"))!;
  const p = await paymentOf(reference);
  expect(JSON.parse(String(snap.init.body)).transaction_details).toEqual({ order_id: p.ref, gross_amount: Number(p.amount) });
  expect(await payments.startPayment(reference, token)).toMatchObject({ snapToken: "snap-token" });
  expect(calls.filter((c) => c.url.includes("/snap/v1/transactions"))).toHaveLength(1);

  await expect(payments.handleMidtransNotification({ ...notify(p.ref, p.amount), signature_key: "0".repeat(128) })).rejects.toMatchObject({ code: "INVALID_SIGNATURE" });
  await expect(payments.handleMidtransNotification(notify(p.ref, "1.00"))).rejects.toMatchObject({ code: "AMOUNT_MISMATCH" });
  expect((await paymentOf(reference)).status).toBe("pending");

  expect(await payments.handleMidtransNotification(notify(p.ref, p.amount))).toMatchObject({ outcome: "applied" });
  expect(await payments.handleMidtransNotification(notify(p.ref, p.amount))).toMatchObject({ outcome: "duplicate" });
  await Promise.all(jobs);
  expect(await eventOf(reference, "payment.succeeded")).toMatchObject({ status: "success", execution_id: "42", attempts: 1 });
  expect(calls.filter((c) => c.url.endsWith("/javamifi-payment-success"))).toHaveLength(1);
  expect(new Headers(calls.find((c) => c.url.endsWith("/javamifi-payment-success"))!.init.headers).get("x-javamifi-secret")).toBe("unit-secret");
  await expect(payments.completeMockPayment(reference, token, "success")).rejects.toMatchObject({ code: "SIMULATOR_DISABLED" });
});

it("never reports n8n success without confirmation, and can be retried", async () => {
  n8n = () => new Response("Workflow was started");
  const { reference } = await place();
  await Promise.all(jobs);
  const event = await eventOf(reference, "order.created");
  expect(event).toMatchObject({ status: "failed", attempts: 3 });
  attempts = 0;
  n8n = (n) => (n < 2 ? new Error("ECONNREFUSED") : Response.json({ ok: true, executionId: "43" }));
  expect(await automation.deliver(event.id)).toMatchObject({ status: "success", attempts: 2, executionId: "43" });
  attempts = 0;
  n8n = () => Response.json({ ok: false }, { status: 403 });
  expect(await automation.deliver(event.id)).toMatchObject({ status: "failed", attempts: 1, error: "n8n rejected the webhook secret." });
});

it("finds an order only with the matching email or token", async () => {
  const { reference, token } = await place();
  expect((await orders.trackOrder(reference, "T@example.com")).total).toBe(244_800);
  await expect(orders.trackOrder(reference, "other@example.com")).rejects.toMatchObject({ code: "ORDER_NOT_FOUND" });
  expect(await orders.orderByToken(reference, randomUUID())).toBeNull();
  expect(await orders.orderByToken(reference, token)).not.toBeNull();
});
