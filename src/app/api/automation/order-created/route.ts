import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { env } from "@/config/env";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { ApiError, body, ok, route } from "@/lib/utils/api";
import { deliver, emitAutomation } from "@/services/automation";

function hasSecret(request: Request) {
  const given = Buffer.from(request.headers.get("x-javamifi-secret") ?? "");
  const expected = Buffer.from(env.N8N_WEBHOOK_SECRET ?? "");
  return expected.length > 0 && given.length === expected.length && timingSafeEqual(given, expected);
}

/** Sends (or re-sends) the order.created event. For administrators or callers holding the webhook secret. */
export const POST = route("POST /automation/order-created", async (request) => {
  if (!hasSecret(request)) await requireAdmin();
  const { reference } = await body(request, z.object({ reference: z.string().min(4).max(40) }));
  const [order] = await db.service((tx) =>
    tx.query<{ id: string; eventId: string | null }>(
      `select o.id, e.id as "eventId" from public.orders o
       left join public.automation_events e on e.order_id = o.id and e.event_type = 'order.created' where o.reference = $1`, [reference]));
  if (!order) throw new ApiError(404, "ORDER_NOT_FOUND", "Unknown order reference.");
  if (order.eventId) return ok(await deliver(order.eventId));
  await emitAutomation("order.created", order.id);
  return ok({ status: "recorded" }, 202);
});
