import { ok, route } from "@/lib/utils/api";
import { rateLimit } from "@/lib/utils/rate-limit";
import { trackSchema } from "@/lib/validation";
import { trackOrder } from "@/services/orders";

/** The email travels in a header so it stays out of URLs, browser history and access logs. */
export const GET = route("GET /orders/track", async (request) => {
  await rateLimit(request, "track", 15, 60);
  const { reference, email } = trackSchema.parse({
    reference: new URL(request.url).searchParams.get("reference") ?? "",
    email: request.headers.get("x-order-email") ?? "",
  });
  return ok(await trackOrder(reference, email));
});
