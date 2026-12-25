import { requireAdmin } from "@/lib/auth";
import { assertSameOrigin, body, ok, route } from "@/lib/utils/api";
import { idParam, type IdContext } from "@/lib/utils/params";
import { orderUpdateSchema } from "@/lib/validation";
import { getOrder, updateFulfillment } from "@/services/admin";

export const GET = route("GET /admin/orders/[id]", async (_request, context: IdContext) =>
  ok(await getOrder(await requireAdmin(), await idParam(context))));

/** Fulfilment only. A body containing paymentStatus is rejected by the strict schema. */
export const PATCH = route("PATCH /admin/orders/[id]", async (request, context: IdContext) => {
  assertSameOrigin(request);
  const admin = await requireAdmin();
  const id = await idParam(context);
  const { fulfillmentStatus } = await body(request, orderUpdateSchema);
  await updateFulfillment(admin, id, fulfillmentStatus);
  return ok(await getOrder(admin, id));
});
