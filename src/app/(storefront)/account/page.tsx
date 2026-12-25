import { ReceiptText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LogoutButton } from "@/components/layout/logout-button";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { FulfillmentBadge, PaymentBadge } from "@/components/ui/status";
import { getSession } from "@/lib/auth";
import { formatDate, formatUsd } from "@/lib/utils";
import { ordersForUser } from "@/services/orders";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };
export default async function AccountPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role === "admin") redirect("/admin");
  const orders = await ordersForUser(session.userId);
  return (
    <div className="page py-10 lg:py-14">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-h-lg font-bold">{session.name ? `Hello, ${session.name}` : "Your account"}</h1><p className="text-fg-2">{session.email}</p></div><LogoutButton /></div>
      <h2 className="mb-4 text-h-sm font-bold">Your orders</h2>
      {orders.length ? (
        <ul className="divide-y divide-line rounded-xl border bg-surface">
          {orders.map((o) => (
            <li key={o.reference}><Link href={`/track-order?reference=${o.reference}`} className="grid gap-3 p-5 transition-colors hover:bg-surface-2 sm:grid-cols-[1fr_auto_auto] sm:items-center sm:gap-6">
              <span className="min-w-0"><span className="num block font-bold">{o.reference}</span><span className="block truncate text-sm text-fg-2">{o.items}, {formatDate(o.createdAt)}</span></span>
              <span className="flex gap-2"><PaymentBadge status={o.paymentStatus} /><FulfillmentBadge status={o.fulfillmentStatus} /></span><span className="num font-bold">{formatUsd(o.total)}</span>
            </Link></li>
          ))}
        </ul>
      ) : <Empty icon={ReceiptText} title="No orders yet" text="Orders you place while logged in appear here."><Button asChild><Link href="/products">Browse plans</Link></Button></Empty>}
    </div>
  );
}
