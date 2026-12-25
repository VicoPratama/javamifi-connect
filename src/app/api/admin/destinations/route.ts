import { requireAdmin } from "@/lib/auth";
import { assertSameOrigin, body, ok, route } from "@/lib/utils/api";
import { destinationSchema } from "@/lib/validation";
import { listDestinations, saveDestination } from "@/services/admin";

export const GET = route("GET /admin/destinations", async () => ok(await listDestinations(await requireAdmin())));

export const POST = route("POST /admin/destinations", async (request) => {
  assertSameOrigin(request);
  const admin = await requireAdmin();
  return ok(await saveDestination(admin, await body(request, destinationSchema)), 201);
});
