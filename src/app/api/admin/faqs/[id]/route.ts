import { requireAdmin } from "@/lib/auth";
import { assertSameOrigin, body, ok, route } from "@/lib/utils/api";
import { idParam, type IdContext } from "@/lib/utils/params";
import { faqSchema } from "@/lib/validation";
import { removeFaq, saveFaq } from "@/services/admin";

export const PATCH = route("PATCH /admin/faqs/[id]", async (request, context: IdContext) => {
  assertSameOrigin(request);
  const admin = await requireAdmin();
  const id = await idParam(context);
  return ok(await saveFaq(admin, await body(request, faqSchema), id));
});

export const DELETE = route("DELETE /admin/faqs/[id]", async (request, context: IdContext) => {
  assertSameOrigin(request);
  const admin = await requireAdmin();
  const id = await idParam(context);
  await removeFaq(admin, id);
  return ok({ id });
});
