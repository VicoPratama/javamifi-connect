import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { FulfillmentBadge, PaymentBadge } from "@/components/ui/status";
import { formatDateTime, formatUsd } from "@/lib/utils";
import type { OrderRow } from "@/services/admin";
import { Table, Td } from "./parts";

export const OrdersTable = ({ rows }: { rows: OrderRow[] }) => (
  <Table label="Orders" minWidth="min-w-[940px]" head={["Reference", "Customer", "Destination", "Placed", "Payment", "Fulfilment", <span key="t" className="block text-right">Total</span>]}>
    {rows.map((o) => (
      <tr key={o.id} className="transition-colors hover:bg-surface-2">
        <Td className="whitespace-nowrap"><Link href={`/admin/orders/${o.id}`} className="num font-bold text-link hover:underline">{o.reference}</Link>{o.isDemo && <Badge tone="yellow" className="ml-2">Sample</Badge>}</Td>
        <Td><span className="block font-semibold">{o.customerName}</span><span className="text-fg-3">{o.customerEmail}</span></Td>
        <Td>{o.destination}</Td><Td className="whitespace-nowrap text-fg-2">{formatDateTime(o.createdAt)}</Td>
        <Td><PaymentBadge status={o.paymentStatus} /></Td><Td><FulfillmentBadge status={o.fulfillmentStatus} /></Td><Td className="num text-right font-bold">{formatUsd(o.total)}</Td>
      </tr>
    ))}
  </Table>
);
