import { requireAdmin } from "@/lib/auth";
import { assertSameOrigin, body, ok, route } from "@/lib/utils/api";
import { idParam, type IdContext } from "@/lib/utils/params";
import { destinationSchema } from "@/lib/validation";
import { removeDestination, saveDestination } from "@/services/admin";

export const PATCH = route("PATCH /admin/destinations/[id]", async (request, context: IdContext) => {
  assertSameOrigin(request);
  const admin = await requireAdmin();
  const id = await idParam(context);
  return ok(await saveDestination(admin, await body(request, destinationSchema), id));
});

export const DELETE = route("DELETE /admin/destinations/[id]", async (request, context: IdContext) => {
  assertSameOrigin(request);
  const admin = await requireAdmin();
  const id = await idParam(context);
  await removeDestination(admin, id);
  return ok({ id });
});
