"use client";
import { ArrowRight, RefreshCw, ShoppingBag, Trash2 } from "lucide-react";
import Link from "next/link";
import { Stepper } from "@/components/checkout/stepper";
import { QuantityStepper } from "@/components/products/plan-configurator";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { Select } from "@/components/ui/form";
import { Media } from "@/components/ui/media";
import { cart } from "@/hooks/use-cart";
import { useQuote } from "@/hooks/use-quote";
import { formatData, formatDays, formatIdr, plural } from "@/lib/utils";
import type { QuoteLine } from "@/types";
import { CouponBox, SummaryCard, Totals } from "./order-summary";

function Line({ line }: { line: QuoteLine }) {
  const options = [...line.siblings].sort((a, b) => (a.dataGb ?? Infinity) - (b.dataGb ?? Infinity) || a.validityDays - b.validityDays);
  return (
    <li data-testid="cart-line" className="grid grid-cols-[88px_minmax(0,1fr)] gap-4 border-t py-6 first:border-t-0 first:pt-0 sm:grid-cols-[132px_minmax(0,1fr)] sm:gap-6">
      <div className="relative h-24 overflow-hidden rounded-lg bg-surface-3 sm:h-32"><Media src={line.imageUrl} alt="" fill sizes="200px" className="object-cover" /></div>
      <div className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0"><Link href={`/products/${line.slug}?variant=${line.variantId}`} className="font-display text-title font-bold hover:underline">{line.name}</Link><p className="text-sm text-fg-2">{line.categoryName}, {line.destination}</p></div>
          <p className="num shrink-0 text-title font-bold">{formatIdr(line.lineTotal)}</p>
        </div>
        {line.issue && <p role="alert" className="text-sm font-semibold text-danger">{line.issue}</p>}
        <div className="mt-auto flex flex-wrap items-center gap-3">
          <Select aria-label={`Plan option for ${line.name}`} value={line.variantId} onChange={(e) => cart.replace(line.variantId, e.target.value)} className="w-full sm:w-60">
            {options.map((v) => <option key={v.id} value={v.id}>{formatData(v.dataGb)}, {formatDays(v.validityDays)}: {formatIdr(v.price)}</option>)}
          </Select>
          <QuantityStepper label={`Quantity of ${line.name}`} value={line.quantity} onChange={(n) => cart.setQuantity(line.variantId, n)} />
          <Button variant="ghost" size="icon" aria-label={`Remove ${line.name}`} onClick={() => cart.remove(line.variantId)} className="ml-auto"><Trash2 className="size-4.5" /></Button>
        </div>
      </div>
    </li>
  );
}

export const QuoteError = ({ message, retry }: { message: string; retry: () => void }) => (
  <Empty icon={RefreshCw} title="We could not price your cart" text={message}><Button onClick={retry}>Try again</Button></Empty>
);
export const SummarySkeleton = () => (
  <div role="status" aria-label="Loading your cart" className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]"><div className="h-80 animate-pulse rounded-xl bg-surface-2" /><div className="h-80 animate-pulse rounded-xl bg-surface-2" /></div>
);

export function CartView() {
  const { quote, error, retry, isEmpty, updating } = useQuote();
  if (isEmpty) {
    return <Empty icon={ShoppingBag} title="Your cart is empty" text="Choose a destination and add a plan. It stays here, on this device, until you are ready."><Button asChild><Link href="/products">Browse plans</Link></Button><Button asChild variant="outline"><Link href="/travel-assistant">Ask the assistant</Link></Button></Empty>;
  }
  if (!quote) return error ? <QuoteError message={error} retry={retry} /> : <SummarySkeleton />;
  const blocked = quote.lines.some((l) => l.issue);
  return (
    <>
      <div className="mb-10"><Stepper current={1} /></div>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section aria-label="Items" className="rounded-xl border bg-surface p-5 sm:p-7">
          <h2 className="mb-6 text-h-sm font-bold">{plural(quote.lines.reduce((n, l) => n + l.quantity, 0), "item")}</h2>
          <ul>{quote.lines.map((l) => <Line key={l.variantId} line={l} />)}</ul>
        </section>
        <SummaryCard>
          <CouponBox quote={quote} />
          <Totals quote={quote} updating={updating} />
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          {blocked || updating ? <Button size="lg" variant="yellow" disabled>{blocked ? "Resolve stock to continue" : "Updating total"}</Button> : <Button asChild size="lg" variant="yellow"><Link href="/checkout">Continue to checkout <ArrowRight className="size-4" /></Link></Button>}
          <p className="text-[13px] text-fg-3">Prices come from the server, not from your browser. You will not be charged until you confirm payment.</p>
        </SummaryCard>
      </div>
    </>
  );
}
