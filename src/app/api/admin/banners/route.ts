import { requireAdmin } from "@/lib/auth";
import { assertSameOrigin, body, ok, route } from "@/lib/utils/api";
import { bannerSchema } from "@/lib/validation";
import { saveBanner } from "@/services/admin";

export const POST = route("POST /admin/banners", async (request) => {
  assertSameOrigin(request);
  const admin = await requireAdmin();
  return ok(await saveBanner(admin, await body(request, bannerSchema)), 201);
});
