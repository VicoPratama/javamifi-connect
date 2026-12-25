"use client";
import { Check, FlaskConical, PackageSearch, QrCode } from "lucide-react";
import { useState, type FormEvent } from "react";
import QRCode from "react-qr-code";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { Segmented } from "@/components/ui/segmented";
import { FulfillmentBadge, PaymentBadge } from "@/components/ui/status";
import { api, messageOf, RequestError } from "@/lib/api-client";
import { cn, formatData, formatDate, formatDateTime, formatDays, formatIdr } from "@/lib/utils";
import { trackSchema } from "@/lib/validation";
import type { TrackedOrder } from "@/types";

const PHONE_STEPS = {
  ios: ["Open Settings, then Mobile Data.", "Tap Add eSIM and choose Use QR Code.", "Name the new line JavaMifi and keep your home SIM for calls.", "After landing, choose JavaMifi for mobile data and switch on Data Roaming."],
  android: ["Open Settings, then Network and internet.", "Tap SIMs, then Add eSIM.", "Scan the QR code and confirm the download.", "After landing, choose JavaMifi for mobile data and switch on Roaming."],
};

function steps(order: TrackedOrder) {
  const physical = order.items.some((i) => i.categorySlug !== "esim");
  const f = order.fulfillmentStatus, paid = order.paymentStatus === "paid" || order.paymentStatus === "refunded";
  const reached = f === "completed" ? 4 : ["ready", "shipped"].includes(f) ? 3 : paid ? 2 : 1;
  return ["Order placed", "Payment confirmed", physical ? "Ready or on its way" : "Plan ready", "Completed"].map((label, i) => ({ label, done: i < reached }));
}

function Result({ order }: { order: TrackedOrder }) {
  const [os, setOs] = useState<"ios" | "android">("ios");
  const esim = order.items.some((i) => i.categorySlug === "esim");
  const physical = order.items.filter((i) => i.categorySlug !== "esim");
  const ready = ["ready", "shipped", "completed"].includes(order.fulfillmentStatus);
  const closed = ["expired", "cancelled"].includes(order.paymentStatus) || order.fulfillmentStatus === "cancelled";
  return (
    <div data-testid="tracking-result" className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <section className="rounded-xl border bg-surface p-5 sm:p-7 lg:col-span-2">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div><p className="text-sm text-fg-2">Placed {formatDateTime(order.createdAt)}</p><h2 className="num mt-0.5 text-h-md font-bold">{order.reference}</h2></div>
          <div className="flex flex-wrap gap-2">{order.isDemo && <Badge tone="yellow">Sample order</Badge>}<PaymentBadge status={order.paymentStatus} /><FulfillmentBadge status={order.fulfillmentStatus} /></div>
        </div>
        {closed ? <p className="mt-6 rounded-lg bg-surface-2 p-4 text-fg-2">This order is closed and will not be fulfilled.</p> : (
          <ol aria-label="Order progress" className="mt-8 grid gap-5 sm:grid-cols-4 sm:gap-0">
            {steps(order).map((s, i, all) => (
              <li key={s.label} className="relative flex items-center gap-3 sm:flex-col sm:items-start sm:pr-4">
                {i < all.length - 1 && <span aria-hidden className={cn("absolute hidden h-1 sm:left-9 sm:right-1 sm:top-3 sm:block sm:rounded-full", all[i + 1].done ? "bg-primary" : "bg-surface-3")} />}
                <span className={cn("grid size-7 shrink-0 place-items-center rounded-full", s.done ? "bg-primary text-white" : "bg-surface-3 text-fg-3")}>{s.done ? <Check className="size-4" aria-label="Done" /> : <span className="num text-[13px] font-bold">{i + 1}</span>}</span>
                <span className={cn("text-sm", s.done ? "font-bold" : "text-fg-2")}>{s.label}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
      <div className="grid gap-6">
        {esim && !closed && (
          <section aria-labelledby="act" className="rounded-xl border bg-surface p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3"><h3 id="act" className="text-h-sm font-bold">Activate your eSIM</h3><Segmented label="Phone type" value={os} onChange={setOs} options={[{ value: "ios", label: "iPhone" }, { value: "android", label: "Android" }]} /></div>
            <ol className="mt-5 grid gap-4">{PHONE_STEPS[os].map((s, i) => <li key={s} className="flex gap-3.5"><span className="num grid size-7 shrink-0 place-items-center rounded-full bg-primary-soft text-sm font-bold text-on-primary-soft">{i + 1}</span><p className="pt-0.5">{s}</p></li>)}</ol>
          </section>
        )}
        {physical.map((i, n) => <section key={n} className="rounded-xl border bg-surface p-5 sm:p-7"><h3 className="text-h-sm font-bold">{i.name}</h3><ol className="mt-4 grid gap-3">{i.activationSteps.map((s, k) => <li key={s} className="flex gap-3.5"><span className="num grid size-7 shrink-0 place-items-center rounded-full bg-primary-soft text-sm font-bold text-on-primary-soft">{k + 1}</span><p className="pt-0.5">{s}</p></li>)}</ol></section>)}
        <section aria-labelledby="hist" className="rounded-xl border bg-surface p-5 sm:p-7">
          <h3 id="hist" className="text-h-sm font-bold">History</h3>
          <ol className="mt-5 grid gap-5 border-l-2 border-line pl-5">{[...order.events].reverse().map((e, i) => <li key={i} className="relative"><span aria-hidden className="absolute -left-[27px] top-1.5 size-3 rounded-full border-2 border-surface bg-primary" /><p className="font-semibold">{e.message}</p><p className="text-[13px] text-fg-3">{formatDateTime(e.createdAt)}</p></li>)}</ol>
        </section>
      </div>
      <div className="grid gap-6">
        {esim && !closed && (
          <section aria-labelledby="qr" className="rounded-xl bg-deep p-6 text-center text-white">
            <h3 id="qr" className="text-h-sm font-bold">Your eSIM QR code</h3>
            {ready ? (
              <><div className="relative mx-auto mt-5 w-fit rounded-lg bg-white p-4"><QRCode value={`DEMO-NOT-AN-ESIM ${order.reference}`} size={168} fgColor="#14243b" aria-label="Demo QR code" /></div><p className="mt-4 flex items-start justify-center gap-2 text-left text-sm text-ice"><FlaskConical className="mt-0.5 size-4 shrink-0" aria-hidden />Demo code. It contains your order reference only and will not install an eSIM.</p></>
            ) : <><QrCode className="mx-auto mt-6 size-12 text-ice" aria-hidden /><p className="mt-4 text-sm text-ice">{order.paymentStatus === "paid" ? "We are preparing your plan. The code appears here when it is ready." : "The code appears here after payment is confirmed."}</p></>}
          </section>
        )}
        <section aria-labelledby="det" className="rounded-xl border bg-surface p-5 sm:p-6">
          <h3 id="det" className="text-h-sm font-bold">Order details</h3>
          <ul className="mt-4 grid gap-3 text-sm">{order.items.map((i, n) => <li key={n} className="flex justify-between gap-3"><span><span className="block font-semibold">{i.name}</span><span className="text-fg-2">{formatData(i.dataGb)}, {formatDays(i.validityDays)}, qty {i.quantity}</span></span><span className="num">{formatIdr(i.lineTotal)}</span></li>)}</ul>
          <dl className="mt-4 grid gap-2 border-t pt-4 text-sm">
            {order.discount > 0 && <div className="flex justify-between text-success"><dt>Discount {order.couponCode}</dt><dd className="num">-{formatIdr(order.discount)}</dd></div>}
            <div className="flex justify-between font-bold"><dt>Total</dt><dd className="num">{formatIdr(order.total)}</dd></div>
            <div className="flex justify-between"><dt className="text-fg-2">Destination</dt><dd>{order.destination}</dd></div>
            {order.travelDate && <div className="flex justify-between"><dt className="text-fg-2">Departure</dt><dd>{formatDate(order.travelDate)}</dd></div>}
            {order.payment?.provider === "mock" && <div className="flex justify-between"><dt className="text-fg-2">Payment</dt><dd>Simulated</dd></div>}
          </dl>
        </section>
      </div>
    </div>
  );
}

export function TrackOrder({ initialReference }: { initialReference: string }) {
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsed = trackSchema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    setFailure(null);
    if (!parsed.success) return setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
    setErrors({});
    setBusy(true);
    try {
      setOrder(await api<TrackedOrder>(`/api/orders/track?reference=${encodeURIComponent(parsed.data.reference)}`, { headers: { "x-order-email": parsed.data.email } }));
    } catch (error) {
      setOrder(null);
      if (error instanceof RequestError) setErrors(error.fields);
      setFailure(messageOf(error));
    } finally { setBusy(false); }
  };
  return (
    <div className="page -mt-10 grid gap-8 pb-16 lg:pb-24">
      <form method="post" noValidate onSubmit={submit} className="relative z-10 grid items-start gap-4 rounded-xl border bg-surface p-5 shadow-lift sm:p-7 md:grid-cols-[1fr_1fr_auto]">
        <Field label="Order reference" error={errors.reference}>{(p) => <Input {...p} name="reference" defaultValue={initialReference} placeholder="JM-2026-XXXXXXXX" autoComplete="off" className="num uppercase placeholder:normal-case" />}</Field>
        <Field label="Email used at checkout" error={errors.email}>{(p) => <Input {...p} name="email" type="email" autoComplete="email" placeholder="you@example.com" />}</Field>
        <Button type="submit" loading={busy} className="md:mt-[26px]"><PackageSearch className="size-4.5" />Track order</Button>
        {failure && <p role="alert" className="text-sm text-danger md:col-span-3">{failure}</p>}
      </form>
      {order ? <Result key={order.reference} order={order} /> : <p className="max-w-[60ch] text-fg-2">Your reference is on the confirmation page and starts with <span className="num font-bold text-fg">JM-</span>. We ask for the email as well, so nobody else can look up your order.</p>}
    </div>
  );
}
