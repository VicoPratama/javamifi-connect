import { CreditCard, FlaskConical } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHead, Table, Td } from "@/components/admin/parts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { Input, Select } from "@/components/ui/form";
import { PaymentBadge, paymentLabel } from "@/components/ui/status";
import { appUrl, modes } from "@/config/env";
import { requireAdminPage } from "@/lib/auth/page";
import { formatDateTime, formatIdr, formatUsd } from "@/lib/utils";
import { listPayments } from "@/services/admin";
import { PAYMENT_STATUSES } from "@/types";

export const metadata: Metadata = { title: "Payments" };
const OUTCOME = { applied: "success", duplicate: "neutral", ignored: "neutral", rejected: "danger" } as Record<string, "success" | "neutral" | "danger">;

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<{ status?: string; provider?: string; search?: string }> }) {
  const admin = await requireAdminPage();
  const q = await searchParams;
  const { payments, events } = await listPayments(admin, q);
  return (
    <>
      <PageHead title="Payments" text="Transactions and the notifications that changed them." />
      <div className="mb-6 flex gap-3 rounded-xl border bg-surface p-5 text-sm">
        {modes.payment === "mock" ? <><FlaskConical className="size-5 shrink-0 text-warning" aria-hidden /><p><strong>Simulator active.</strong> No Midtrans server key is set, so checkout uses the demo simulator and no money moves. Add MIDTRANS_SERVER_KEY to switch.</p></>
          : <><CreditCard className="size-5 shrink-0 text-link" aria-hidden /><p><strong>Midtrans {modes.midtransProduction ? "Production" : "Sandbox"} is configured.</strong> Set the notification URL in the Midtrans dashboard to <span className="num break-all">{appUrl()}/api/payments/webhook</span>.</p></>}
      </div>
      <form className="mb-5 flex flex-wrap gap-3">
        <Input type="search" name="search" aria-label="Search transactions" placeholder="Transaction reference" defaultValue={q.search} className="min-w-56 flex-1" />
        <Select name="status" aria-label="Status" defaultValue={q.status} className="w-full sm:w-48"><option value="">All statuses</option>{PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{paymentLabel(s)}</option>)}</Select>
        <Select name="provider" aria-label="Provider" defaultValue={q.provider} className="w-full sm:w-44"><option value="">All providers</option><option value="midtrans">Midtrans</option><option value="mock">Simulator</option></Select>
        <Button type="submit" variant="soft">Filter</Button>
      </form>
      {payments.length ? (
        <Table label="Transactions" minWidth="min-w-[960px]" head={["Transaction", "Order", "Provider", "Status", "Charged", "Value", "Created"]}>
          {payments.map((p) => <tr key={p.id}><Td className="num">{p.transactionRef}{p.providerTransactionId && <span className="block text-[13px] text-fg-3">{p.providerTransactionId}</span>}</Td><Td><Link href={`/admin/orders/${p.orderId}`} className="num font-bold text-link hover:underline">{p.orderReference}</Link></Td><Td>{p.provider === "midtrans" ? "Midtrans" : <Badge tone="yellow">{p.isDemo ? "Sample" : "Simulator"}</Badge>}</Td><Td><PaymentBadge status={p.status} /></Td><Td className="num">{formatIdr(p.chargeAmount)}</Td><Td className="num">{formatUsd(p.amount)}</Td><Td className="whitespace-nowrap text-fg-2">{formatDateTime(p.createdAt)}</Td></tr>)}
        </Table>
      ) : <Empty icon={CreditCard} title="No transactions found" text="Change the filters, or complete a test checkout." />}
      <h2 className="mb-4 mt-10 text-title font-bold">Notification log</h2>
      {events.length ? (
        <Table label="Notification log" minWidth="min-w-[860px]" head={["Received", "Transaction", "Reported status", "Source", "Outcome", "Detail"]}>
          {events.map((e) => <tr key={e.id}><Td className="whitespace-nowrap text-fg-2">{formatDateTime(e.createdAt)}</Td><Td className="num">{e.transactionRef}</Td><Td>{e.transactionStatus}</Td><Td>{{ webhook: "Webhook", status_api: "Status check", mock: "Simulator" }[e.source] ?? e.source}</Td><Td><Badge tone={OUTCOME[e.outcome] ?? "neutral"} className="capitalize">{e.outcome}</Badge></Td><Td className="text-fg-2">{e.detail ?? "Status updated"}</Td></tr>)}
        </Table>
      ) : <p className="rounded-xl border bg-surface p-6 text-fg-2">No notifications received yet.</p>}
    </>
  );
}
