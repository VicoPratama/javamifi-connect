import { requireAdmin } from "@/lib/auth";
import { assertSameOrigin, body, ok, route } from "@/lib/utils/api";
import { idParam, type IdContext } from "@/lib/utils/params";
import { categorySchema } from "@/lib/validation";
import { removeCategory, saveCategory } from "@/services/admin";

export const PATCH = route("PATCH /admin/categories/[id]", async (request, context: IdContext) => {
  assertSameOrigin(request);
  const admin = await requireAdmin();
  const id = await idParam(context);
  return ok(await saveCategory(admin, await body(request, categorySchema), id));
});

export const DELETE = route("DELETE /admin/categories/[id]", async (request, context: IdContext) => {
  assertSameOrigin(request);
  const admin = await requireAdmin();
  const id = await idParam(context);
  await removeCategory(admin, id);
  return ok({ id });
});
