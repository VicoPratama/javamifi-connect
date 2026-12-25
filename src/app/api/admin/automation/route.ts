import { requireAdmin } from "@/lib/auth";
import { ok, route } from "@/lib/utils/api";
import { listAutomationEvents } from "@/services/admin";
import { automationHealth } from "@/services/automation";

export const GET = route("GET /admin/automation", async () => {
  const admin = await requireAdmin();
  const [health, events] = await Promise.all([automationHealth(), listAutomationEvents(admin)]);
  return ok({ health, events });
});
