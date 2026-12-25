import { requireAdmin } from "@/lib/auth";
import { assertSameOrigin, body, ok, route } from "@/lib/utils/api";
import { faqSchema } from "@/lib/validation";
import { saveFaq } from "@/services/admin";

export const POST = route("POST /admin/faqs", async (request) => {
  assertSameOrigin(request);
  const admin = await requireAdmin();
  return ok(await saveFaq(admin, await body(request, faqSchema)), 201);
});
