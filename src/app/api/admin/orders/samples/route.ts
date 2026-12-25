import { requireAdmin } from "@/lib/auth";
import { assertSameOrigin, ok, route } from "@/lib/utils/api";
import { removeSampleOrders } from "@/services/admin";

export const DELETE = route("DELETE /admin/orders/samples", async (request) => {
  assertSameOrigin(request);
  await requireAdmin();
  return ok({ removed: await removeSampleOrders() });
});
