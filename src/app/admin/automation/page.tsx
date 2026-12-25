import { CircleCheck, CircleX, Unplug } from "lucide-react";
import type { Metadata } from "next";
import { AutomationEvents } from "@/components/admin/automation-events";
import { PageHead } from "@/components/admin/parts";
import { modes } from "@/config/env";
import { requireAdminPage } from "@/lib/auth/page";
import { listAutomationEvents } from "@/services/admin";
import { automationHealth, webhookUrl } from "@/services/automation";

export const metadata: Metadata = { title: "Automation" };
const VIEW = { connected: { icon: CircleCheck, tone: "text-success", title: "n8n is reachable" }, unreachable: { icon: CircleX, tone: "text-danger", title: "n8n is not answering" }, not_configured: { icon: Unplug, tone: "text-fg-3", title: "n8n is not connected" } };

export default async function AutomationPage() {
  const admin = await requireAdminPage();
  const [health, events] = await Promise.all([automationHealth(), listAutomationEvents(admin)]);
  const { icon: Icon, tone, title } = VIEW[health.state];
  return (
    <>
      <PageHead title="Automation" text="Order events sent to n8n, and what n8n answered." />
      <section aria-label="Connection" data-testid="n8n-status" data-state={health.state} className="mb-9 rounded-xl border bg-surface p-6">
        <div className="flex gap-4"><Icon className={`size-6 shrink-0 ${tone}`} aria-hidden /><div><h2 className="text-title font-bold">{title}</h2><p className="text-fg-2">{health.detail}</p></div></div>
        {modes.automation && <dl className="mt-5 grid gap-3 border-t pt-5 text-sm md:grid-cols-2">{([["Order created", "order.created"], ["Payment succeeded", "payment.succeeded"]] as const).map(([label, type]) => <div key={type}><dt className="text-fg-3">{label}</dt><dd className="num break-all">{webhookUrl(type)}</dd></div>)}</dl>}
        <p className="mt-5 text-[13px] text-fg-3">An event counts as confirmed only when the workflow replies with its own execution ID. An HTTP 200 alone is not enough.</p>
      </section>
      <AutomationEvents events={events} connected={modes.automation} />
    </>
  );
}
