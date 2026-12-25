"use client";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cart } from "@/hooks/use-cart";
import { cn, formatData, formatDays, formatUsd } from "@/lib/utils";
import { dataOptions, defaultVariant, destinationLabel, resolveVariant, validityOptions } from "@/lib/utils/product";
import type { Product } from "@/types";
import { addToCart } from "./product-card";
import { TripCalculator } from "./trip-calculator";

const tile = "flex min-h-12 flex-col items-center justify-center rounded-md border border-line bg-field px-2 py-2 text-center font-semibold transition-colors hover:border-primary aria-checked:border-primary aria-checked:bg-primary aria-checked:text-white";

export function QuantityStepper({ value, onChange, max = 20, label }: { value: number; onChange: (n: number) => void; max?: number; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex h-10 items-center rounded-md border bg-field">
      <button type="button" aria-label="Decrease quantity" disabled={value <= 1} onClick={() => onChange(value - 1)} className="grid h-full w-10 place-items-center disabled:opacity-40"><Minus className="size-4" /></button>
      <output className="num w-7 text-center font-bold">{value}</output>
      <button type="button" aria-label="Increase quantity" disabled={value >= max} onClick={() => onChange(value + 1)} className="grid h-full w-10 place-items-center disabled:opacity-40"><Plus className="size-4" /></button>
    </div>
  );
}

/** Radio-tile group that also moves with the arrow keys. */
function Tiles<T extends string | number | null>({ label, options, value, onChange, render, className }: { label: string; options: T[]; value: T; onChange: (v: T) => void; render: (v: T) => string; className?: string }) {
  return (
    <div>
      <p className="mb-2 text-sm font-bold">{label}</p>
      <div role="radiogroup" aria-label={label} className={cn("grid gap-2", className)}
        onKeyDown={(e) => {
          const step = ["ArrowRight", "ArrowDown"].includes(e.key) ? 1 : ["ArrowLeft", "ArrowUp"].includes(e.key) ? -1 : 0;
          if (!step) return;
          e.preventDefault();
          const next = (options.indexOf(value) + step + options.length) % options.length;
          onChange(options[next]);
          (e.currentTarget.children[next] as HTMLElement).focus();
        }}>
        {options.map((o) => <button key={String(o)} type="button" role="radio" aria-checked={o === value} tabIndex={o === value ? 0 : -1} onClick={() => onChange(o)} className={tile}>{render(o)}</button>)}
      </div>
    </div>
  );
}

export function PlanConfigurator({ product: p, initialVariant }: { product: Product; initialVariant?: string }) {
  const router = useRouter();
  const start = p.variants.find((v) => v.id === initialVariant) ?? defaultVariant(p);
  const [dataGb, setData] = useState(start.dataGb);
  const [days, setDays] = useState(start.validityDays);
  const [quantity, setQuantity] = useState(1);
  const variant = resolveVariant(p.variants, dataGb, days)!;
  const soldOut = p.stock === 0;
  const max = Math.min(20, p.stock ?? 20);

  return (
    <>
      <section aria-label="Configure your plan" className="rounded-xl border bg-surface p-6 shadow-card sm:p-7 lg:sticky lg:top-26 lg:col-start-2 lg:row-span-5 lg:row-start-1">
        <div className="flex items-start justify-between gap-4 border-b pb-5">
          <div><h2 className="text-h-sm font-bold">Build your plan</h2><p className="text-sm text-fg-2">{destinationLabel(p)}</p></div>
          <Badge tone={soldOut ? "danger" : "success"}>{soldOut ? "Out of stock" : p.stock !== null ? `${p.stock} in stock` : "Available"}</Badge>
        </div>
        <div className="mt-5 grid gap-6">
          <Tiles label="Data allowance" options={dataOptions(p.variants)} value={dataGb} render={formatData} className="grid-cols-2"
            onChange={(gb) => { setData(gb); setDays(resolveVariant(p.variants, gb, days)!.validityDays); }} />
          <Tiles label="Validity" options={validityOptions(p.variants, dataGb)} value={variant.validityDays} render={formatDays} className="grid-cols-3" onChange={setDays} />
        </div>
        <div className="mt-6 rounded-lg bg-surface-2 p-4">
          <div className="flex items-center justify-between gap-3">
            <div><p className="font-semibold" data-testid="selected-plan">{formatData(variant.dataGb)}, {formatDays(variant.validityDays)}</p><p className="num text-[13px] text-fg-2">{formatUsd(variant.price)} each</p></div>
            <QuantityStepper label="Quantity" value={quantity} onChange={setQuantity} max={max} />
          </div>
        </div>
        <div className="mt-5 flex items-baseline justify-between"><span className="font-semibold">Total</span><span data-testid="plan-price" aria-live="polite" className="num text-h-lg font-bold text-link">{formatUsd(Math.round(variant.price * quantity * 100) / 100)}</span></div>
        <div className="mt-4 grid gap-3">
          <Button size="lg" disabled={soldOut} onClick={() => addToCart(p, variant.id, quantity)}><ShoppingBag className="size-4.5" />Add to Cart</Button>
          <Button size="lg" variant="yellow" disabled={soldOut} onClick={() => { cart.add(variant.id, quantity); router.push("/checkout"); }}>Buy Now</Button>
        </div>
        <p className="mt-4 text-[13px] text-fg-3">Prices are demonstration data. The server checks the final price again at checkout.</p>
      </section>
      <TripCalculator variants={p.variants} days={variant.validityDays} current={dataGb} onApply={(v) => { setData(v.dataGb); setDays(v.validityDays); }} />
    </>
  );
}
