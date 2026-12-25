import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { FulfillmentForm } from "@/components/admin/order-tools";
import { PageHead, Panel, Table, Td } from "@/components/admin/parts";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { Badge } from "@/components/ui/badge";
import { FulfillmentBadge, PaymentBadge } from "@/components/ui/status";
import { requireAdminPage } from "@/lib/auth/page";
import { formatData, formatDate, formatDateTime, formatDays, formatIdr } from "@/lib/utils";
import { ApiError } from "@/lib/utils/api";
import { getOrder } from "@/services/admin";

export const metadata: Metadata = { title: "Order" };
const METHOD: Record<string, string> = { card: "Card", ewallet: "E-wallet", bank_transfer: "Bank transfer" };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminPage();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const o = await getOrder(admin, id).catch((e) => { if (e instanceof ApiError && e.status === 404) notFound(); throw e; });
  const facts = [["Name", o.customerName], ["Email", o.customerEmail], ["Phone", o.customerPhone], ["Destination", o.destination], ["Departure", o.travelDate ? formatDate(o.travelDate) : "Not given"], ["Preferred method", METHOD[o.paymentMethod] ?? o.paymentMethod]];
  return (
    <>
      <Breadcrumbs className="mb-3 text-fg-2" items={[{ label: "Orders", href: "/admin/orders" }, { label: o.reference }]} />
      <PageHead title={o.reference} text={`Placed ${formatDateTime(o.createdAt)}`}>{o.isDemo && <Badge tone="yellow">Sample order</Badge>}<PaymentBadge status={o.paymentStatus} /><FulfillmentBadge status={o.fulfillmentStatus} /></PageHead>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="grid gap-5">
          <Table label="Items" minWidth="min-w-[560px]" head={["Item", "Plan", "Qty", "Unit", "Total"]}>
            {o.items.map((i) => <tr key={i.id}><Td className="font-semibold">{i.name}<span className="block font-normal text-fg-3">{i.destination}</span></Td><Td>{formatData(i.dataGb)}, {formatDays(i.validityDays)}</Td><Td className="num">{i.quantity}</Td><Td className="num">{formatIdr(i.unitPrice)}</Td><Td className="num font-bold">{formatIdr(i.lineTotal)}</Td></tr>)}
            <tr><Td colSpan={4} className="text-right text-fg-2">Subtotal{o.discount > 0 && ` less ${formatIdr(o.discount)} (${o.couponCode})`}</Td><Td className="num">{formatIdr(o.subtotal)}</Td></tr>
            <tr><Td colSpan={4} className="text-right font-bold">Total</Td><Td className="num text-title font-bold">{formatIdr(o.total)}</Td></tr>
          </Table>
          <Panel title="Payment">
            {o.payments.map((p) => <dl key={p.id} className="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-3">{[["Provider", p.provider === "mock" ? (o.isDemo ? "Sample data" : "Simulator (demo)") : "Midtrans"], ["Transaction", p.transactionRef], ["Type", p.paymentType ?? "Not chosen yet"], ["Charged", formatIdr(p.chargeAmount)], ["Currency", p.fxRate === 1 ? "Rupiah" : `Rupiah, from USD at ${formatIdr(p.fxRate)}`], ["Paid at", p.paidAt ? formatDateTime(p.paidAt) : "Not paid"]].map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-fg-3">{k}</dt><dd className="break-words font-semibold">{v}</dd></div>)}</dl>)}
            <p className="mt-5 border-t pt-4 text-[13px] text-fg-3">Payment status changes only through a verified provider notification. It cannot be edited here.</p>
          </Panel>
        </div>
        <div className="grid gap-5">
          <Panel title="Fulfilment"><FulfillmentForm key={o.fulfillmentStatus} id={o.id} current={o.fulfillmentStatus} payment={o.paymentStatus} /></Panel>
          <Panel title="Customer"><dl className="grid gap-3 text-sm">{facts.map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-fg-3">{k}</dt><dd className="min-w-0 break-words text-right font-semibold">{v}</dd></div>)}</dl></Panel>
          <Panel title="History"><ol className="grid gap-4 text-sm">{[...o.events].reverse().map((e) => <li key={e.id}><p className="font-semibold">{e.message}</p><p className="text-fg-3">{formatDateTime(e.createdAt)}</p></li>)}</ol></Panel>
        </div>
      </div>
    </>
  );
}
