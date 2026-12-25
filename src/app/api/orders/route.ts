import { getSession } from "@/lib/auth";
import { assertSameOrigin, body, ok, route } from "@/lib/utils/api";
import { rateLimit } from "@/lib/utils/rate-limit";
import { orderSchema } from "@/lib/validation";
import { placeOrder } from "@/services/orders";

export const POST = route("POST /orders", async (request) => {
  assertSameOrigin(request);
  await rateLimit(request, "orders", 10, 60);
  const input = await body(request, orderSchema);
  const session = await getSession();
  return ok(await placeOrder(input, session?.userId ?? null), 201);
});
