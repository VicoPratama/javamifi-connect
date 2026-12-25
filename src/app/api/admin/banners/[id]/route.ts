import { requireAdmin } from "@/lib/auth";
import { assertSameOrigin, body, ok, route } from "@/lib/utils/api";
import { idParam, type IdContext } from "@/lib/utils/params";
import { bannerSchema } from "@/lib/validation";
import { removeBanner, saveBanner } from "@/services/admin";

export const PATCH = route("PATCH /admin/banners/[id]", async (request, context: IdContext) => {
  assertSameOrigin(request);
  const admin = await requireAdmin();
  const id = await idParam(context);
  return ok(await saveBanner(admin, await body(request, bannerSchema), id));
});

export const DELETE = route("DELETE /admin/banners/[id]", async (request, context: IdContext) => {
  assertSameOrigin(request);
  const admin = await requireAdmin();
  const id = await idParam(context);
  await removeBanner(admin, id);
  return ok({ id });
});
