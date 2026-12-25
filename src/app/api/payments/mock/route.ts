import { assertSameOrigin, body, ok, route } from "@/lib/utils/api";
import { rateLimit } from "@/lib/utils/rate-limit";
import { mockPaymentSchema } from "@/lib/validation";
import { completeMockPayment } from "@/services/payments";

/** DEMO SIMULATOR. No money moves. Disabled as soon as a Midtrans server key is configured. */
export const POST = route("POST /payments/mock", async (request) => {
  assertSameOrigin(request);
  await rateLimit(request, "payments", 20, 60);
  const { reference, token, outcome } = await body(request, mockPaymentSchema);
  return ok(await completeMockPayment(reference, token, outcome));
});
