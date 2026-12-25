import { requireAdmin } from "@/lib/auth";
import { ok, route } from "@/lib/utils/api";
import { dashboard } from "@/services/admin";

export const GET = route("GET /admin/dashboard", async (request) =>
  ok(await dashboard(await requireAdmin(), new URL(request.url).searchParams.get("sample") !== "false")));
