import { requireAdmin } from "@/lib/auth";
import { assertSameOrigin, ok, route } from "@/lib/utils/api";
import { idParam, type IdContext } from "@/lib/utils/params";
import { deliver } from "@/services/automation";

export const POST = route("POST /admin/automation/[id]/retry", async (request, context: IdContext) => {
  assertSameOrigin(request);
  await requireAdmin();
  return ok(await deliver(await idParam(context)));
});
