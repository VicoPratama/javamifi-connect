import { assertSameOrigin, body, ok, route } from "@/lib/utils/api";
import { rateLimit } from "@/lib/utils/rate-limit";
import { orderAccessSchema } from "@/lib/validation";
import { syncPayment } from "@/services/payments";

/** Re-checks a pending payment with Midtrans, server to server. */
export const POST = route("POST /payments/status", async (request) => {
  assertSameOrigin(request);
  await rateLimit(request, "payment-status", 40, 60);
  const { reference, token } = await body(request, orderAccessSchema);
  return ok({ status: await syncPayment(reference, token) });
});
