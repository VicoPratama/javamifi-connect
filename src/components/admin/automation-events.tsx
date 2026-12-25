"use client";
import { RefreshCw, RotateCw, Workflow } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Badge, type Tone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Empty } from "@/components/ui/empty";
import { api, messageOf } from "@/lib/api-client";
import { formatDateTime } from "@/lib/utils";
import { Table, Td } from "./parts";

export interface AutomationEvent { id: string; type: string; orderReference: string; status: "pending" | "success" | "failed" | "skipped"; attempts: number; responseCode: number | null; executionId: string | null; error: string | null; result: unknown; executedAt: string | null; createdAt: string }
const STATUS: Record<AutomationEvent["status"], [string, Tone]> = { success: ["Confirmed by n8n", "success"], failed: ["Failed", "danger"], pending: ["Sending", "warning"], skipped: ["Not sent", "neutral"] };
const TYPE: Record<string, string> = { "order.created": "Order created", "payment.succeeded": "Payment succeeded" };

export function AutomationEvents({ events, connected }: { events: AutomationEvent[]; connected: boolean }) {
  const router = useRouter();
  const [refreshing, start] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [detail, setDetail] = useState<AutomationEvent | null>(null);
  const retry = async (e: AutomationEvent) => {
    setBusy(e.id);
    try { const r = await api<{ status: string; error: string | null }>(`/api/admin/automation/${e.id}/retry`, { method: "POST" }); if (r.status === "success") toast.success("n8n confirmed the event"); else toast.error(r.error ?? "Delivery failed"); }
    catch (error) { toast.error(messageOf(error)); }
    finally { setBusy(null); router.refresh(); }
  };
  return (
    <>
      <div className="mb-4 flex items-center justify-between"><h2 className="text-title font-bold">Events</h2><Button size="sm" variant="soft" loading={refreshing} onClick={() => start(() => router.refresh())}>{!refreshing && <RefreshCw className="size-4" />}Refresh</Button></div>
      {events.length ? (
        <Table label="Automation events" minWidth="min-w-[980px]" head={["Event", "Order", "Status", "Attempts", "Execution", "Last result", "When", <span key="a" className="sr-only">Actions</span>]}>
          {events.map((e) => (
            <tr key={e.id} data-testid="automation-row" data-status={e.status}><Td className="font-semibold">{TYPE[e.type] ?? e.type}</Td><Td className="num">{e.orderReference}</Td><Td><Badge tone={STATUS[e.status][1]}>{STATUS[e.status][0]}</Badge></Td><Td className="num">{e.attempts}</Td><Td className="num">{e.executionId ?? "None"}</Td>
              <Td className="max-w-72 text-fg-2">{e.error ?? (e.responseCode ? `HTTP ${e.responseCode}` : "Waiting")}</Td><Td className="whitespace-nowrap text-fg-2">{formatDateTime(e.executedAt ?? e.createdAt)}</Td>
              <Td className="whitespace-nowrap text-right">{e.result != null && <Button variant="ghost" size="sm" onClick={() => setDetail(e)}>Details</Button>}{e.status !== "success" && <Button variant="outline" size="sm" disabled={!connected} loading={busy === e.id} onClick={() => retry(e)} title={connected ? undefined : "Connect n8n first"}>{busy !== e.id && <RotateCw className="size-3.5" />}Retry</Button>}</Td></tr>
          ))}
        </Table>
      ) : <Empty icon={Workflow} title="No events yet" text="Place an order and its event appears here, with the result n8n reported." />}
      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)} title="Response from n8n" description={detail?.orderReference}><pre className="num overflow-x-auto whitespace-pre-wrap break-words rounded-md bg-surface-2 p-4 text-[13px]">{JSON.stringify(detail?.result, null, 2)}</pre></Dialog>
    </>
  );
}
