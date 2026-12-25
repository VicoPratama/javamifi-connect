"use client";
import { CircleCheck, CircleX, Clock3, FlaskConical, TimerOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { api, messageOf } from "@/lib/api-client";
import { formatData, formatDays, formatUsd } from "@/lib/utils";
import type { PaymentStart } from "@/services/payments";
import type { PaymentStatus, TrackedOrder } from "@/types";
import { Stepper } from "./stepper";

const VIEW: Record<PaymentStatus, { icon: typeof Clock3; tone: string; title: string; text: string }> = {
  paid: { icon: CircleCheck, tone: "bg-success-soft text-on-success-soft", title: "Payment confirmed", text: "Your order is in. We are preparing your plan, and you can follow each step on the tracking page." },
  pending: { icon: Clock3, tone: "bg-warning-soft text-on-warning-soft", title: "Waiting for payment", text: "We have your order and will update it as soon as the payment is confirmed." },
  challenge: { icon: Clock3, tone: "bg-warning-soft text-on-warning-soft", title: "Payment under review", text: "The payment provider is checking this transaction. Nothing more is needed from you now." },
  failed: { icon: CircleX, tone: "bg-danger-soft text-on-danger-soft", title: "Payment declined", text: "You have not been charged. Try again with the same or another payment method." },
  expired: { icon: TimerOff, tone: "bg-surface-2 text-fg-2", title: "Payment expired", text: "The time to pay ran out and the order is closed. Place a new order when you are ready." },
  cancelled: { icon: CircleX, tone: "bg-surface-2 text-fg-2", title: "Payment cancelled", text: "This order is closed and you have not been charged." },
  refunded: { icon: CircleCheck, tone: "bg-surface-2 text-fg-2", title: "Payment refunded", text: "The payment for this order was returned." },
};

export function PaymentResult({ order, token, startFailed }: { order: TrackedOrder & { email: string }; token: string; startFailed: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(startFailed ? "Your order is saved, but the payment page could not open. Try again below." : null);
  const { icon: Icon, tone, title, text } = VIEW[order.paymentStatus];
  const open = ["pending", "failed"].includes(order.paymentStatus);
  const mock = order.payment?.provider === "mock";
  const watch = !mock && ["pending", "challenge"].includes(order.paymentStatus);

  // Midtrans can confirm a moment after the redirect. Ask the server to re-check, for about two minutes.
  useEffect(() => {
    if (!watch) return;
    let count = 0;
    const check = async () => {
      count++;
      try {
        const { status } = await api<{ status: PaymentStatus }>("/api/payments/status", { body: { reference: order.reference, token } });
        if (status !== order.paymentStatus) router.refresh();
      } catch { /* the next tick tries again */ }
      if (count >= 24) clearInterval(timer);
    };
    const timer = setInterval(check, 5000);
    void check();
    return () => clearInterval(timer);
  }, [watch, order.reference, order.paymentStatus, token, router]);

  const pay = async () => {
    setBusy(true);
    setError(null);
    try {
      const p = await api<PaymentStart>("/api/payments/create", { body: { reference: order.reference, token } });
      if (p.mode === "mock") router.push(p.redirectUrl); else window.location.assign(p.redirectUrl);
    } catch (e) { setError(messageOf(e)); setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <Stepper current={3} />
      <section aria-live="polite" className="mt-10 overflow-hidden rounded-xl border bg-surface shadow-card">
        <div className="p-6 text-center sm:p-10">
          <span className={`mx-auto grid size-16 place-items-center rounded-full ${tone}`}><Icon className="size-8" aria-hidden /></span>
          <h1 data-testid="result-title" data-status={order.paymentStatus} className="mt-5 text-h-lg font-bold">{title}</h1>
          <p className="mx-auto mt-2 max-w-md text-fg-2">{text}</p>
          {mock && <p className="mx-auto mt-4 flex w-fit items-center gap-2 rounded-full bg-warning-soft px-4 py-1.5 text-[13px] font-semibold text-on-warning-soft"><FlaskConical className="size-4" aria-hidden />Simulated payment, no money moved</p>}
          {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            {open && <Button size="lg" variant="yellow" loading={busy} onClick={pay}>{order.paymentStatus === "failed" ? "Try payment again" : "Complete payment"}</Button>}
            <Button asChild size="lg" variant={open ? "outline" : "primary"}><Link href={`/track-order?reference=${order.reference}`}>Track this order</Link></Button>
            {!open && <Button asChild size="lg" variant="outline"><Link href="/products">Browse more plans</Link></Button>}
          </div>
        </div>
        <div className="border-t bg-surface-2 p-6 sm:px-10">
          <dl className="flex flex-wrap justify-between gap-4"><div><dt className="text-[13px] text-fg-2">Order reference</dt><dd data-testid="order-reference" className="num text-title font-bold">{order.reference}</dd></div><div><dt className="text-[13px] text-fg-2">Track with</dt><dd className="font-semibold">{order.email}</dd></div><div><dt className="text-[13px] text-fg-2">Total</dt><dd className="num text-title font-bold">{formatUsd(order.total)}</dd></div></dl>
          <ul className="mt-5 grid gap-2 border-t border-line-strong pt-4 text-sm">{order.items.map((i, n) => <li key={n} className="flex justify-between gap-4"><span>{i.quantity} × {i.name}, {formatData(i.dataGb)}, {formatDays(i.validityDays)}</span><span className="num">{formatUsd(i.lineTotal)}</span></li>)}</ul>
        </div>
      </section>
    </div>
  );
}
