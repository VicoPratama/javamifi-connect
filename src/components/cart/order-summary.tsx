"use client";
import { Tag, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { cart } from "@/hooks/use-cart";
import { cn, formatIdr, formatUsd } from "@/lib/utils";
import type { Quote } from "@/types";

export function CouponBox({ quote }: { quote: Quote }) {
  const [code, setCode] = useState("");
  const applied = quote.coupon;
  if (applied) {
    return (
      <div role="status" className={cn("flex items-center justify-between gap-3 rounded-md px-3.5 py-2.5 text-sm", applied.applied ? "bg-success-soft text-on-success-soft" : "bg-danger-soft text-on-danger-soft")}>
        <span><strong className="num">{applied.code}</strong> {applied.message}</span>
        <button type="button" aria-label={`Remove code ${applied.code}`} onClick={() => cart.setCoupon(null)} className="grid size-8 shrink-0 place-items-center rounded-sm hover:bg-black/10"><X className="size-4" /></button>
      </div>
    );
  }
  return (
    <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (code.trim()) { cart.setCoupon(code.trim().toUpperCase()); setCode(""); } }}>
      <Input aria-label="Coupon code" placeholder="Coupon code" value={code} maxLength={40} onChange={(e) => setCode(e.target.value)} className="uppercase placeholder:normal-case" />
      <Button type="submit" variant="soft"><Tag className="size-4" />Apply</Button>
    </form>
  );
}

export function Totals({ quote, updating }: { quote: Quote; updating?: boolean }) {
  return (
    <dl aria-busy={updating} className={cn("grid gap-2.5 transition-opacity", updating && "opacity-55")}>
      <div className="flex justify-between"><dt className="text-fg-2">Subtotal</dt><dd className="num" data-testid="subtotal">{formatUsd(quote.subtotal)}</dd></div>
      {quote.discount > 0 && <div className="flex justify-between text-success"><dt>Discount</dt><dd className="num" data-testid="discount">-{formatUsd(quote.discount)}</dd></div>}
      <div className="flex items-baseline justify-between border-t pt-3"><dt className="font-bold">Total</dt><dd className="num text-h-md font-bold" data-testid="total">{formatUsd(quote.total)}</dd></div>
      <div className="flex justify-between text-[13px] text-fg-3"><dt>Charged in rupiah</dt><dd className="num">{formatIdr(quote.charge.amountIdr)}</dd></div>
    </dl>
  );
}

export function SummaryCard({ title = "Order summary", children }: { title?: string; children: ReactNode }) {
  return <section aria-label={title} className="rounded-xl border bg-surface p-6 shadow-card sm:p-7 lg:sticky lg:top-26"><h2 className="text-h-sm font-bold">{title}</h2><div className="mt-5 grid gap-5">{children}</div></section>;
}
