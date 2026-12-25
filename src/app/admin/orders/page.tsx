import { ReceiptText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { OrderFilters, RemoveSamples } from "@/components/admin/order-tools";
import { OrdersTable } from "@/components/admin/orders-table";
import { PageHead } from "@/components/admin/parts";
import { SampleToggle } from "@/components/admin/sample-toggle";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { requireAdminPage } from "@/lib/auth/page";
import { plural } from "@/lib/utils";
import { countSampleOrders, listOrders } from "@/services/admin";

export const metadata: Metadata = { title: "Orders" };
const SIZE = 20;
type Query = Partial<Record<"search" | "payment" | "fulfillment" | "sample" | "page", string>>;

export default async function OrdersPage({ searchParams }: { searchParams: Promise<Query> }) {
  const admin = await requireAdminPage();
  const q = await searchParams;
  const page = Math.max(1, Math.trunc(Number(q.page)) || 1);
  const [{ rows, total }, samples] = await Promise.all([listOrders(admin, { search: q.search, payment: q.payment, fulfillment: q.fulfillment, includeSample: q.sample !== "false", limit: SIZE, offset: (page - 1) * SIZE }), countSampleOrders(admin)]);
  const link = (n: number) => `/admin/orders?${new URLSearchParams({ ...(q as Record<string, string>), page: String(n) })}`;
  return (
    <>
      <PageHead title="Orders" text={plural(total, "order")}><SampleToggle count={samples} /><RemoveSamples count={samples} /></PageHead>
      <OrderFilters />
      {rows.length ? <OrdersTable rows={rows} /> : <Empty icon={ReceiptText} title="No orders found" text="Change the filters, or place a test order in the store." />}
      {total > SIZE && <nav aria-label="Pages" className="mt-5 flex items-center justify-between"><p className="text-sm text-fg-2">Page {page} of {Math.ceil(total / SIZE)}</p><div className="flex gap-2">{page > 1 && <Button asChild variant="outline" size="sm"><Link href={link(page - 1)}>Previous</Link></Button>}{page * SIZE < total && <Button asChild variant="outline" size="sm"><Link href={link(page + 1)}>Next</Link></Button>}</div></nav>}
    </>
  );
}
