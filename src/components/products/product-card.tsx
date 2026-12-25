"use client";
import { Check, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Flag, Media } from "@/components/ui/media";
import { cart } from "@/hooks/use-cart";
import { cn, formatData, formatDays, formatUsd, plural } from "@/lib/utils";
import { defaultVariant, destinationLabel } from "@/lib/utils/product";
import type { Product } from "@/types";

/** Adds one unit and confirms with a link to the cart. */
export function addToCart(product: Pick<Product, "name">, variantId: string, quantity = 1) {
  cart.add(variantId, quantity);
  toast.success(`${product.name} added to cart`, { action: <Link href="/cart" className="ml-auto shrink-0 font-bold text-link hover:underline">View cart</Link> });
}

/** One line in a plan list. Columns line up, so data, days and price compare at a glance. */
export function ProductCard({ product: p }: { product: Product }) {
  const v = defaultVariant(p);
  const [added, setAdded] = useState(false);
  const soldOut = p.stock === 0;
  const low = p.stock !== null && p.stock <= 10;
  const href = `/products/${p.slug}?variant=${v.id}`;
  const single = p.destinations.length === 1 ? p.destinations[0] : null;
  return (
    <article data-testid="product-card" className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-4 gap-y-4 border-b py-5 sm:grid-cols-[8rem_minmax(0,1fr)_auto] sm:gap-x-6">
      <Link href={href} tabIndex={-1} aria-hidden className="relative block h-20 overflow-hidden rounded-md bg-surface-3 sm:h-full sm:min-h-24">
        <Media src={p.imageUrl} alt="" fill sizes="180px" className="object-cover" />
      </Link>
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-x-2 text-[13px] text-fg-2">
          {single && <Flag code={single.code} className="h-3 w-auto" />}{p.categoryName}, {destinationLabel(p)}
          {p.badge && <span className="bg-yellow px-1.5 font-semibold text-navy">{p.badge}</span>}
        </p>
        <h3 className="mt-0.5 text-h-sm font-bold"><Link href={href} className="hover:text-link">{p.name}</Link></h3>
        <dl className="mt-2.5 flex flex-wrap gap-x-4 gap-y-2 text-sm sm:gap-x-7">
          {[["Data", formatData(v.dataGb)], ["Valid for", formatDays(v.validityDays)], ["Network (demo)", p.networkType ?? "Varies"]].map(([k, value]) => (
            <div key={k}><dt className="text-xs text-fg-3 sm:text-[13px]">{k}</dt><dd className="num text-base font-semibold">{value}</dd></div>
          ))}
        </dl>
      </div>
      <div className="col-span-2 flex items-center justify-between gap-4 sm:col-span-1 sm:flex-col sm:items-end">
        <div className="sm:text-right">
          <p className="num text-h-md font-bold">{formatUsd(v.price)}</p>
          <p className={cn("text-[13px] text-fg-3", (soldOut || low) && "font-semibold text-danger")}>{soldOut ? "Out of stock" : low ? `Only ${p.stock} left` : plural(p.variants.length, "option")}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="icon" disabled={soldOut} aria-label={`Add ${p.name} to cart`} onClick={() => { addToCart(p, v.id); setAdded(true); setTimeout(() => setAdded(false), 1500); }}>{added ? <Check className="size-4.5" /> : <Plus className="size-4.5" />}</Button>
          <Button asChild className="h-10"><Link href={href} aria-label={`View details: ${p.name}`}>View details</Link></Button>
        </div>
      </div>
    </article>
  );
}
