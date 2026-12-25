import { requireAdmin } from "@/lib/auth";
import { assertSameOrigin, body, ok, route } from "@/lib/utils/api";
import { contentPatchSchema } from "@/lib/validation";
import { getContent, updateContent } from "@/services/admin";

export const GET = route("GET /admin/content", async () => ok(await getContent(await requireAdmin())));

export const PATCH = route("PATCH /admin/content", async (request) => {
  assertSameOrigin(request);
  const admin = await requireAdmin();
  await updateContent(admin, await body(request, contentPatchSchema));
  return ok(await getContent(admin));
});
