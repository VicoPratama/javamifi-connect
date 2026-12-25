import { ReceiptText } from "lucide-react";
import Link from "next/link";
import { Bars, SalesChart } from "@/components/admin/charts";
import { OrdersTable } from "@/components/admin/orders-table";
import { PageHead, Panel } from "@/components/admin/parts";
import { SampleToggle } from "@/components/admin/sample-toggle";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { paymentLabel } from "@/components/ui/status";
import { requireAdminPage } from "@/lib/auth/page";
import { formatIdr, plural } from "@/lib/utils";
import { dashboard } from "@/services/admin";

const COLORS: Record<string, string> = { esim: "var(--chart-1)", "pocket-wifi": "var(--chart-2)", "travel-sim": "var(--chart-3)" };

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ sample?: string }> }) {
  const admin = await requireAdminPage();
  const includeSample = (await searchParams).sample !== "false";
  const { totals: t, sales, categories, statuses, topDestinations, recent } = await dashboard(admin, includeSample);
  const revenue = t.revenueMidtrans + t.revenueMock;
  const mixed = includeSample && t.sample > 0;
  return (
    <>
      <PageHead title="Dashboard" text={mixed ? "Figures include sample orders, which are labelled in every list." : "Figures from orders placed in this store."}><SampleToggle count={t.sample} /></PageHead>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-[1.7fr_1fr_1fr_1fr]">
        <section aria-label="Paid revenue" className="rounded-xl bg-deep p-6 text-white sm:col-span-2 xl:col-span-1">
          <h2 className="font-sans text-sm font-semibold tracking-normal text-ice">Paid revenue</h2>
          <p data-testid="revenue" className="mt-1 font-display text-display-md font-bold">{formatIdr(revenue)}</p>
          <p className="mt-3 text-[13px] text-ice">Midtrans {formatIdr(t.revenueMidtrans)}. Simulated or sample {formatIdr(t.revenueMock)}, no money received.</p>
        </section>
        {[
          { label: "Orders", value: t.orders, note: plural(t.customers, "customer"), href: "/admin/orders" },
          { label: "Awaiting payment", value: t.pending, note: "Pending or under review", href: "/admin/orders?payment=pending" },
          { label: "Active products", value: t.products, note: plural(t.destinations, "active destination"), href: "/admin/products" },
        ].map((k) => (
          <Link key={k.label} href={k.href} className="rounded-xl border bg-surface p-6 transition-shadow hover:shadow-lift"><span className="block text-sm font-semibold text-fg-2">{k.label}</span><span className="mt-1 block font-display text-h-lg font-bold">{k.value.toLocaleString("en-US")}</span><span className="mt-2 block text-[13px] text-fg-3">{k.note}</span></Link>
        ))}
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.7fr_1fr]">
        <Panel title="Paid revenue per day, last 30 days"><SalesChart data={sales} /></Panel>
        <Panel title="Revenue by plan type"><Bars rows={categories.map((c) => ({ label: c.name, value: c.total, display: formatIdr(c.total), detail: plural(c.units, "unit"), color: COLORS[c.slug] ?? "var(--line-strong)" }))} /><p className="mt-5 text-[13px] text-fg-3">Before order discounts.</p></Panel>
      </div>
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <Panel title="Top destinations">{topDestinations.length ? <Bars rows={topDestinations.map((d) => ({ label: d.name, value: d.total, display: formatIdr(d.total), detail: plural(d.orders, "order") }))} /> : <p className="text-fg-2">Paid orders appear here.</p>}</Panel>
        <Panel title="Orders by payment status">{statuses.length ? <Bars rows={statuses.map((s) => ({ label: paymentLabel(s.status), value: s.count, display: String(s.count), color: s.status === "paid" ? "var(--success)" : ["pending", "challenge"].includes(s.status) ? "var(--chart-2)" : s.status === "failed" ? "var(--danger)" : "var(--line-strong)" }))} /> : <p className="text-fg-2">No orders yet.</p>}</Panel>
      </div>
      <div className="mb-4 mt-9 flex items-center justify-between"><h2 className="text-title font-bold">Recent orders</h2><Button asChild variant="link"><Link href="/admin/orders">All orders</Link></Button></div>
      {recent.length ? <OrdersTable rows={recent} /> : <Empty icon={ReceiptText} title="No orders yet" text="Place a test order in the store and it appears here." />}
    </>
  );
}
