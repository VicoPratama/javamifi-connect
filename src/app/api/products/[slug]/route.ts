import { ApiError, ok, route } from "@/lib/utils/api";
import { getProduct } from "@/services/catalog";

export const GET = route("GET /products/[slug]", async (_request, { params }: { params: Promise<{ slug: string }> }) => {
  const product = await getProduct((await params).slug);
  if (!product) throw new ApiError(404, "NOT_FOUND", "This plan is not available.");
  return ok(product);
});
