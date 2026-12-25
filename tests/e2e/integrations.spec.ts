import { createHash } from "node:crypto";
import { ADMIN_STATE, DEGRADED, MAIN, run } from "../helpers/env";
import { buy, expect, open, orderByApi, test } from "./fixtures";
import { request as newRequest } from "@playwright/test";

async function admin(origin: string) {
  const context = await newRequest.newContext({ baseURL: origin, ...(origin === MAIN ? { storageState: ADMIN_STATE } : {}) });
  if (origin !== MAIN) expect((await context.post("/api/auth/login", { data: { email: run.adminEmail, password: run.adminPassword } })).ok()).toBe(true);
  return context;
}
const eventsFor = async (context: Awaited<ReturnType<typeof admin>>, reference: string) => {
  const { data } = await (await context.get("/api/admin/automation")).json();
  return (data.events ?? data).filter((e: { orderReference: string }) => e.orderReference === reference) as { id: string; type: string; status: string; executionId: string | null; error: string | null; attempts: number }[];
};

test("country API: live data is used and named", async ({ page }) => {
  await open(page, "/destinations/jp");
  await expect(page.getByTestId("country-source")).toHaveAttribute("data-source", /^(restcountries|countries\.dev)$/);
  await expect(page.getByText("Japanese yen", { exact: false }).first()).toBeVisible();
});
test("country API outage: the page still sells from the catalogue", async ({ page }) => {
  await open(page, `${DEGRADED}/destinations/jp`);
  await expect(page.getByTestId("country-source")).toHaveAttribute("data-source", "unavailable");
  await expect(page.getByTestId("product-card").first()).toBeVisible();
});
test("n8n: both events are confirmed with an execution ID", async ({ page }) => {
  await buy(page);
  await page.getByRole("button", { name: /Approve payment/ }).click();
  const reference = (await page.getByTestId("order-reference").textContent())!;
  const context = await admin(MAIN);
  await expect.poll(async () => (await eventsFor(context, reference)).map((e) => `${e.type}:${e.status}`).sort(), { timeout: 20_000 }).toEqual(["order.created:success", "payment.succeeded:success"]);
  for (const e of await eventsFor(context, reference)) expect(e.executionId).toBeTruthy();
});
test("n8n unavailable: the order goes through and the failure is shown", async ({ page, request }) => {
  const { reference } = await orderByApi(request, DEGRADED);
  const context = await admin(DEGRADED);
  await expect.poll(async () => (await eventsFor(context, reference))[0]?.status, { timeout: 20_000 }).toBe("failed");
  const [event] = await eventsFor(context, reference);
  expect(event).toMatchObject({ error: "n8n is unreachable.", executionId: null, attempts: 3 });
  await page.context().addCookies((await context.storageState()).cookies);
  await open(page, `${DEGRADED}/admin/automation`);
  await expect(page.getByTestId("n8n-status")).toHaveAttribute("data-state", "unreachable");
  await page.getByTestId("automation-row").filter({ hasText: reference }).getByRole("button", { name: "Retry" }).click();
  await expect(page.locator("[data-sonner-toast]").getByText("n8n is unreachable.")).toBeVisible();
  expect((await eventsFor(context, reference))[0].attempts).toBe(6);
});
test("Midtrans notification: signature, amount and duplicates", async ({ request }) => {
  const { reference, token } = await orderByApi(request, DEGRADED);
  const context = await admin(DEGRADED);
  const { data } = await (await context.get(`/api/admin/payments?search=${reference}`)).json();
  const payment = data.payments[0];
  const amount = `${payment.chargeAmount}.00`;
  const notice = (gross = amount, key = run.midtransSignatureKey) => ({ order_id: payment.transactionRef, status_code: "200", gross_amount: gross, transaction_status: "settlement", transaction_id: "e2e", payment_type: "qris", signature_key: createHash("sha512").update(`${payment.transactionRef}200${gross}${key}`).digest("hex") });
  const send = (body: unknown) => request.post(`${DEGRADED}/api/payments/webhook`, { data: body });
  expect((await send(notice(amount, "guess"))).status()).toBe(403);
  expect((await send(notice(amount, run.midtransKey))).status()).toBe(403);
  expect((await send(notice("1.00"))).ok()).toBe(false);
  expect((await (await context.get(`/api/admin/payments?search=${reference}`)).json()).data.payments[0].status).toBe("pending");
  expect((await (await send(notice())).json()).data.outcome).toBe("applied");
  expect((await (await send(notice())).json()).data.outcome).toBe("duplicate");
  expect((await (await context.get(`/api/admin/payments?search=${reference}`)).json()).data.payments[0].status).toBe("paid");
  // The simulator must be off as soon as Midtrans is configured.
  expect((await request.post(`${DEGRADED}/api/payments/mock`, { data: { reference, token, outcome: "success" } })).ok()).toBe(false);
});
test("order API refuses tampered totals and foreign tokens", async ({ request }) => {
  const { data: product } = await (await request.get("/api/products/japan-travel-esim")).json();
  const data = { name: "X Y", email: "x@example.com", phone: "+6281234567890", destination: "Japan", travelDate: "", paymentMethod: "card", lines: [{ variantId: product.variants[0].id, quantity: 1 }], expectedTotal: 0.01, idempotencyKey: crypto.randomUUID() };
  expect((await request.post("/api/orders", { data })).status()).toBe(409);
  const { reference } = await orderByApi(request);
  expect((await request.post("/api/payments/mock", { data: { reference, token: crypto.randomUUID(), outcome: "success" } })).status()).toBe(404);
  expect((await request.post("/api/orders", { data, headers: { origin: "https://evil.example" } })).status()).toBe(403);
});
