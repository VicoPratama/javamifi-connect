import { requireAdmin } from "@/lib/auth";
import { assertSameOrigin, body, ok, route } from "@/lib/utils/api";
import { productSchema } from "@/lib/validation";
import { listProducts, saveProduct } from "@/services/admin";

export const GET = route("GET /admin/products", async () => ok(await listProducts(await requireAdmin())));

export const POST = route("POST /admin/products", async (request) => {
  assertSameOrigin(request);
  const admin = await requireAdmin();
  return ok(await saveProduct(admin, await body(request, productSchema)), 201);
});
