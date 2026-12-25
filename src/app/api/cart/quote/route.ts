import { body, ok, route } from "@/lib/utils/api";
import { quoteSchema } from "@/lib/validation";
import { quoteCart } from "@/services/pricing";

/** Prices a cart from the database. Safe to call often; nothing is stored. */
export const POST = route("POST /cart/quote", async (request) => {
  const { lines, coupon } = await body(request, quoteSchema);
  return ok(await quoteCart(lines, coupon));
});
