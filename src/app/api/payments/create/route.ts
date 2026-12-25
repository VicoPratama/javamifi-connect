import { assertSameOrigin, body, ok, route } from "@/lib/utils/api";
import { rateLimit } from "@/lib/utils/rate-limit";
import { orderAccessSchema } from "@/lib/validation";
import { startPayment } from "@/services/payments";

export const POST = route("POST /payments/create", async (request) => {
  assertSameOrigin(request);
  await rateLimit(request, "payments", 20, 60);
  const { reference, token } = await body(request, orderAccessSchema);
  return ok(await startPayment(reference, token));
});
