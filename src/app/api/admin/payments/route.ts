import { requireAdmin } from "@/lib/auth";
import { ok, route } from "@/lib/utils/api";
import { listPayments } from "@/services/admin";

export const GET = route("GET /admin/payments", async (request) => {
  const q = new URL(request.url).searchParams;
  return ok(await listPayments(await requireAdmin(), { status: q.get("status") ?? "", provider: q.get("provider") ?? "", search: q.get("search") ?? "" }));
});
