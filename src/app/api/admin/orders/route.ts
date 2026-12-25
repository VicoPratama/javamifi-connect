import { requireAdmin } from "@/lib/auth";
import { ok, route } from "@/lib/utils/api";
import { listOrders } from "@/services/admin";

export const GET = route("GET /admin/orders", async (request) => {
  const q = new URL(request.url).searchParams;
  const page = Math.max(1, Number(q.get("page")) || 1);
  return ok(await listOrders(await requireAdmin(), {
    search: q.get("search") ?? "", payment: q.get("payment") ?? "", fulfillment: q.get("fulfillment") ?? "",
    includeSample: q.get("sample") !== "false", limit: 20, offset: (page - 1) * 20,
  }));
});
