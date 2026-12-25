import { requireAdmin } from "@/lib/auth";
import { assertSameOrigin, body, ok, route } from "@/lib/utils/api";
import { idParam, type IdContext } from "@/lib/utils/params";
import { productSchema } from "@/lib/validation";
import { removeProduct, saveProduct } from "@/services/admin";

export const PATCH = route("PATCH /admin/products/[id]", async (request, context: IdContext) => {
  assertSameOrigin(request);
  const admin = await requireAdmin();
  const id = await idParam(context);
  return ok(await saveProduct(admin, await body(request, productSchema), id));
});

export const DELETE = route("DELETE /admin/products/[id]", async (request, context: IdContext) => {
  assertSameOrigin(request);
  const admin = await requireAdmin();
  const id = await idParam(context);
  await removeProduct(admin, id);
  return ok({ id });
});
