import { requireAdmin } from "@/lib/auth";
import { assertSameOrigin, body, ok, route } from "@/lib/utils/api";
import { categorySchema } from "@/lib/validation";
import { listCategories, saveCategory } from "@/services/admin";

export const GET = route("GET /admin/categories", async () => ok(await listCategories(await requireAdmin())));

export const POST = route("POST /admin/categories", async (request) => {
  assertSameOrigin(request);
  const admin = await requireAdmin();
  return ok(await saveCategory(admin, await body(request, categorySchema)), 201);
});
