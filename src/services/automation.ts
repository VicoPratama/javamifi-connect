import "server-only";
import { env, modes } from "@/config/env";
import { db, json } from "@/lib/db";
import { ApiError } from "@/lib/utils/api";

export type AutomationEventType = "order.created" | "payment.succeeded";

const PATHS: Record<AutomationEventType, string> = {
  "order.created": "javamifi-order-created",
  "payment.succeeded": "javamifi-payment-success",
};
const MAX_ATTEMPTS = 3;
const NOT_CONNECTED = "n8n is not connected. Set N8N_WEBHOOK_URL and N8N_WEBHOOK_SECRET.";

/** N8N_WEBHOOK_URL is the webhook base, e.g. https://n8n.example.com/webhook */
export const webhookUrl = (type: AutomationEventType) => `${env.N8N_WEBHOOK_URL!.replace(/\/$/, "")}/${PATHS[type]}`;

async function buildPayload(eventId: string, type: AutomationEventType, orderId: string) {
  const [order] = await db.service((tx) =>
    tx.query<Record<string, unknown>>(
      `select o.reference, o.customer_name as "customerName", o.customer_email as "customerEmail", o.destination,
         o.travel_date::text as "travelDate", o.currency, o.subtotal::float8 as subtotal, o.discount::float8 as discount,
         o.total::float8 as total, o.payment_status as "paymentStatus", p.provider as "paymentProvider",
         p.payment_type as "paymentType", p.transaction_ref as "transactionRef", p.charge_amount::float8 as "chargeAmountIdr",
         (select jsonb_agg(jsonb_build_object('name', i.product_name, 'category', i.category_slug, 'dataGb', i.data_gb, 'validityDays', i.validity_days,
            'quantity', i.quantity, 'lineTotal', i.line_total)) from public.order_items i where i.order_id = o.id) as items
       from public.orders o join lateral (select * from public.payments where order_id = o.id order by created_at desc limit 1) p on true
       where o.id = $1`,
      [orderId],
    ),
  );
  return { eventId, eventType: type, occurredAt: new Date().toISOString(), simulatedPayment: order.paymentProvider === "mock", order };
}

/** Records the event, then delivers it. Failures are stored for retry and never break checkout. */
export async function emitAutomation(type: AutomationEventType, orderId: string) {
  try {
    const [event] = await db.service((tx) =>
      tx.query<{ id: string }>(
        `insert into public.automation_events (event_type, order_id, order_reference, status, error)
         select $1, o.id, o.reference, $3, $4 from public.orders o where o.id = $2
         on conflict (event_type, order_id) do nothing returning id`,
        [type, orderId, modes.automation ? "pending" : "skipped", modes.automation ? null : NOT_CONNECTED],
      ),
    );
    if (event && modes.automation) await deliver(event.id);
  } catch (error) {
    console.error(`[automation] ${type}`, error instanceof Error ? error.message : "unknown error");
  }
}

interface Delivery { status: "success" | "failed"; attempts: number; code: number | null; executionId: string | null; result: unknown; error: string | null }

async function post(url: string, payload: unknown): Promise<Delivery> {
  let last: Delivery = { status: "failed", attempts: 0, code: null, executionId: null, result: null, error: "Not attempted" };
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json", "x-javamifi-secret": env.N8N_WEBHOOK_SECRET! },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(10_000),
        cache: "no-store",
      });
      const raw = await response.text();
      let result: { ok?: boolean; executionId?: string; error?: string } | null = null;
      try { result = JSON.parse(raw); } catch { /* handled below */ }
      // A 200 alone is not proof: the workflow must confirm that it processed the event.
      if (response.ok && result?.ok === true) {
        return { status: "success", attempts: attempt, code: response.status, executionId: result.executionId ?? null, result, error: null };
      }
      last = {
        status: "failed", attempts: attempt, code: response.status, executionId: result?.executionId ?? null, result,
        error: response.status === 404 ? "Workflow not found. Import it into n8n and activate it."
          : response.status === 401 || response.status === 403 ? "n8n rejected the webhook secret."
            : result?.error ?? `n8n responded ${response.status} without confirming execution.`,
      };
      if (response.status >= 400 && response.status < 500 && response.status !== 429) return last; // retrying cannot help
    } catch (error) {
      last = { ...last, attempts: attempt, code: null, error: error instanceof Error && error.name === "TimeoutError" ? "n8n did not answer within 10 seconds." : "n8n is unreachable." };
    }
    if (attempt < MAX_ATTEMPTS) await new Promise((r) => setTimeout(r, 400 * 2 ** (attempt - 1)));
  }
  return last;
}

export async function deliver(eventId: string): Promise<Delivery> {
  if (!modes.automation) throw new ApiError(409, "AUTOMATION_NOT_CONNECTED", NOT_CONNECTED);
  const [event] = await db.service((tx) =>
    tx.query<{ type: AutomationEventType; orderId: string }>(
      `select event_type as type, order_id as "orderId" from public.automation_events where id = $1`, [eventId]),
  );
  if (!event) throw new ApiError(404, "EVENT_NOT_FOUND", "That automation event no longer exists.");
  const payload = await buildPayload(eventId, event.type, event.orderId);
  const delivery = await post(webhookUrl(event.type), payload);
  await db.service((tx) =>
    tx.query(
      `update public.automation_events set status = $2, attempts = attempts + $3, response_code = $4, execution_id = $5,
         result = $6::text::jsonb, error = $7, payload = $8::text::jsonb, executed_at = now() where id = $1`,
      [eventId, delivery.status, delivery.attempts, delivery.code, delivery.executionId, json(delivery.result), delivery.error, json(payload)],
    ),
  );
  return delivery;
}

/** Live reachability of the n8n instance. Does not trigger a workflow. */
export async function automationHealth(): Promise<{ state: "connected" | "unreachable" | "not_configured"; detail: string }> {
  if (!modes.automation) return { state: "not_configured", detail: NOT_CONNECTED };
  const origin = new URL(env.N8N_WEBHOOK_URL!).origin;
  try {
    const response = await fetch(`${origin}/healthz`, { signal: AbortSignal.timeout(3000), cache: "no-store" });
    return response.ok
      ? { state: "connected", detail: `n8n is answering at ${origin}.` }
      : { state: "unreachable", detail: `n8n health check responded ${response.status}.` };
  } catch {
    return { state: "unreachable", detail: `n8n did not answer at ${origin}.` };
  }
}
