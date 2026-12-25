"use client";
import { Building2, CreditCard, FlaskConical, ShoppingBag, Smartphone } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { QuoteError, SummarySkeleton } from "@/components/cart/cart-view";
import { CouponBox, SummaryCard, Totals } from "@/components/cart/order-summary";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { Field, Input, Select } from "@/components/ui/form";
import { Media } from "@/components/ui/media";
import { cart } from "@/hooks/use-cart";
import { useQuote } from "@/hooks/use-quote";
import { api, messageOf, RequestError } from "@/lib/api-client";
import { cn, formatData, formatDays, formatUsd } from "@/lib/utils";
import { customerSchema } from "@/lib/validation";
import type { PaymentStart } from "@/services/payments";
import { Stepper } from "./stepper";

const METHODS = [
  { value: "card", label: "Card", hint: "Credit or debit", icon: CreditCard },
  { value: "ewallet", label: "E-wallet", hint: "GoPay, ShopeePay, QRIS", icon: Smartphone },
  { value: "bank_transfer", label: "Bank transfer", hint: "Virtual account", icon: Building2 },
] as const;

interface Props { mode: "midtrans" | "mock"; sandbox: boolean; destinations: string[]; customer: { name: string; email: string } | null; today: string }

export function CheckoutForm({ mode, sandbox, destinations, customer, today }: Props) {
  const router = useRouter();
  const { quote, error, retry, isEmpty, updating } = useQuote();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [method, setMethod] = useState<(typeof METHODS)[number]["value"]>("card");
  const [busy, setBusy] = useState(false);
  // One key per checkout attempt: a double click or retry returns the same order.
  const attempt = useRef<{ key: string; signature: string } | null>(null);

  if (isEmpty && !busy) return <Empty icon={ShoppingBag} title="Nothing to check out yet" text="Add a plan to your cart first."><Button asChild><Link href="/products">Browse plans</Link></Button></Empty>;
  if (!quote) return error ? <QuoteError message={error} retry={retry} /> : <SummarySkeleton />;

  const guess = quote.lines.map((l) => l.destination).find((d) => destinations.includes(d)) ?? "";
  const blocked = quote.lines.some((l) => l.issue) || Boolean(quote.coupon && !quote.coupon.applied);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setFailure(null);
    const parsed = customerSchema.safeParse({ ...Object.fromEntries(new FormData(form)), paymentMethod: method });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) next[String(issue.path[0])] ??= issue.message;
      setErrors(next);
      (form.elements.namedItem(Object.keys(next)[0]) as HTMLElement | null)?.focus();
      return;
    }
    setErrors({});
    setBusy(true);
    const order = { ...parsed.data, lines: quote.lines.map(({ variantId, quantity }) => ({ variantId, quantity })), coupon: quote.coupon?.applied ? quote.coupon.code : null, expectedTotal: quote.total };
    const signature = JSON.stringify(order);
    if (attempt.current?.signature !== signature) attempt.current = { key: crypto.randomUUID(), signature };
    try {
      const { reference, token } = await api<{ reference: string; token: string }>("/api/orders", { body: { ...order, idempotencyKey: attempt.current.key } });
      const result = `/checkout/result?order=${reference}&token=${token}`;
      let payment: PaymentStart | null = null;
      // The order exists from here on. If payment cannot start, the result page offers a retry.
      try { payment = await api<PaymentStart>("/api/payments/create", { body: { reference, token } }); } catch { /* shown on the result page */ }
      cart.clear();
      if (!payment) router.replace(`${result}&start=failed`);
      else if (payment.mode === "mock") router.replace(payment.redirectUrl);
      else window.location.assign(payment.redirectUrl);
    } catch (e) {
      setBusy(false);
      if (e instanceof RequestError) {
        setErrors(e.fields);
        if (["PRICE_CHANGED", "OUT_OF_STOCK", "ITEM_UNAVAILABLE", "COUPON_INVALID"].includes(e.code)) retry();
      }
      setFailure(messageOf(e));
    }
  };

  return (
    <>
      <div className="mb-10"><Stepper current={2} /></div>
      <form method="post" noValidate onSubmit={submit} className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="grid gap-6">
          <section aria-labelledby="traveler" className="rounded-xl border bg-surface p-5 sm:p-7">
            <h1 id="traveler" className="text-h-md font-bold">Traveler details</h1>
            <p className="mt-1 text-sm text-fg-2">We use these for your order confirmation and tracking.</p>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <Field label="Full name" error={errors.name} className="sm:col-span-2">{(p) => <Input {...p} name="name" autoComplete="name" defaultValue={customer?.name} />}</Field>
              <Field label="Email" error={errors.email} hint="Needed to track the order.">{(p) => <Input {...p} name="email" type="email" autoComplete="email" defaultValue={customer?.email} />}</Field>
              <Field label="Phone or WhatsApp" error={errors.phone} hint="Include the country code.">{(p) => <Input {...p} name="phone" type="tel" autoComplete="tel" placeholder="+62 812 3456 7890" />}</Field>
              <Field label="Travel destination" error={errors.destination}>{(p) => <Select {...p} name="destination" defaultValue={guess}><option value="">Choose a destination</option>{destinations.map((d) => <option key={d}>{d}</option>)}</Select>}</Field>
              <Field label="Departure date (optional)" error={errors.travelDate}>{(p) => <Input {...p} name="travelDate" type="date" min={today} />}</Field>
            </div>
          </section>
          <section aria-labelledby="pay" className="rounded-xl border bg-surface p-5 sm:p-7">
            <h2 id="pay" className="text-h-sm font-bold">Payment method</h2>
            <fieldset className="mt-5 grid gap-3 sm:grid-cols-3">
              <legend className="sr-only">Payment method</legend>
              {METHODS.map(({ value, label, hint, icon: Icon }) => (
                <label key={value} className={cn("flex cursor-pointer items-center gap-3 rounded-lg border p-4 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring sm:flex-col sm:items-start", method === value ? "border-primary bg-primary-soft text-on-primary-soft" : "hover:border-line-strong")}>
                  <input type="radio" name="paymentMethod" value={value} checked={method === value} onChange={() => setMethod(value)} className="sr-only" />
                  <Icon className="size-5.5" aria-hidden /><span><span className="block font-bold">{label}</span><span className="block text-[13px] opacity-85">{hint}</span></span>
                </label>
              ))}
            </fieldset>
            {mode === "mock" ? (
              <div className="mt-5 flex gap-3 rounded-lg bg-warning-soft p-4 text-sm text-on-warning-soft"><FlaskConical className="mt-0.5 size-5 shrink-0" aria-hidden /><p><strong>Demo payment.</strong> No payment gateway is connected, so the next page is a simulator where you choose the outcome. No money moves.</p></div>
            ) : (
              <p className="mt-5 rounded-lg bg-surface-2 p-4 text-sm text-fg-2">You will enter payment details on Midtrans{sandbox ? " Sandbox, a test environment where no real money moves" : ""}. This site never sees your card number.</p>
            )}
          </section>
        </div>
        <SummaryCard>
          <ul className="grid gap-4">
            {quote.lines.map((l) => (
              <li key={l.variantId} className="flex gap-3">
                <span className="relative size-14 shrink-0 overflow-hidden rounded-md bg-surface-3"><Media src={l.imageUrl} alt="" fill sizes="84px" className="object-cover" /></span>
                <span className="min-w-0 flex-1 text-sm"><span className="block truncate font-bold">{l.name}</span><span className="block text-fg-2">{formatData(l.dataGb)}, {formatDays(l.validityDays)}, qty {l.quantity}</span>{l.issue && <span className="block text-danger">{l.issue}</span>}</span>
                <span className="num text-sm">{formatUsd(l.lineTotal)}</span>
              </li>
            ))}
          </ul>
          {quote.coupon ? <CouponBox quote={quote} /> : <p className="text-[13px] text-fg-3">Have a code? <Link href="/cart" className="font-semibold text-link underline-offset-4 hover:underline">Add it in your cart</Link>.</p>}
          <Totals quote={quote} updating={updating} />
          {failure && <p role="alert" className="rounded-md bg-danger-soft px-4 py-3 text-sm text-on-danger-soft">{failure}</p>}
          <Button type="submit" size="lg" variant="yellow" loading={busy} disabled={blocked || updating}>{busy ? "Placing your order" : `Place order, ${formatUsd(quote.total)}`}</Button>
        </SummaryCard>
      </form>
    </>
  );
}
