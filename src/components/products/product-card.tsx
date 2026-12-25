"use client";
import { Check, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Flag, Media } from "@/components/ui/media";
import { cart } from "@/hooks/use-cart";
import { cn, formatData, formatDays, formatIdr, plural } from "@/lib/utils";
import { defaultVariant, destinationLabel } from "@/lib/utils/product";
import type { Product } from "@/types";

/** Adds one unit and confirms with a link to the cart. */
export function addToCart(product: Pick<Product, "name">, variantId: string, quantity = 1) {
  cart.add(variantId, quantity);
  toast.success(`${product.name} added to cart`, { action: <Link href="/cart" className="ml-auto shrink-0 font-bold text-link hover:underline">View cart</Link> });
}

export function ProductCard({ product: p }: { product: Product }) {
  const v = defaultVariant(p);
  const [added, setAdded] = useState(false);
  const soldOut = p.stock === 0;
  const href = `/products/${p.slug}?variant=${v.id}`;
  const wifi = p.categorySlug === "pocket-wifi";
  const multi = p.destinations.length > 1;
  return (
    <article data-testid="product-card" className={cn("flex flex-col overflow-hidden rounded-xl border bg-surface transition-shadow duration-200 hover:shadow-lift", wifi && "border-transparent bg-deep text-white")}>
      <Link href={href} tabIndex={-1} aria-hidden className="relative block h-40 overflow-hidden bg-surface-3">
        <Media src={p.imageUrl} alt="" fill sizes="(min-width:1280px) 460px, (min-width:640px) 50vw, 100vw" className="object-cover" />
        <span className={cn("absolute inset-0 bg-linear-to-t to-transparent to-70%", wifi ? "from-deep" : "from-navy/60")} />
        <span className="absolute left-4 top-4 flex gap-2"><Badge tone="white">{p.categoryName}</Badge>{p.badge && <Badge tone="yellow">{p.badge}</Badge>}</span>
        {!wifi && <span className="absolute bottom-3 left-4 flex items-center gap-2 text-sm font-semibold text-white">{!multi && p.destinations[0] && <Flag code={p.destinations[0].code} />}{destinationLabel(p)}</span>}
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-h-sm font-bold"><Link href={href} className={cn("hover:underline", wifi && "on-dark")}>{p.name}</Link></h3>
        <p className={cn("mt-0.5 text-sm", wifi ? "text-ice" : "text-fg-2")}>{wifi ? `${destinationLabel(p)}. ${p.tagline}` : p.tagline}</p>
        <dl className={cn("mt-4 grid grid-cols-3 gap-px overflow-hidden rounded-md border text-sm", wifi ? "border-white/20 bg-white/20" : "bg-line")}>
          {[["Data", formatData(v.dataGb)], ["Validity", formatDays(v.validityDays)], ["Network", p.networkType ?? "Varies"]].map(([k, val]) => (
            <div key={k} className={cn("px-3 py-2", wifi ? "bg-deep" : "bg-surface")}><dt className={cn("text-xs", wifi ? "text-ice" : "text-fg-3")}>{k}</dt><dd className="num font-bold">{val}</dd></div>
          ))}
        </dl>
        <p className={cn("mt-3 text-[13px]", wifi ? "text-ice" : "text-fg-3", soldOut && "font-semibold text-danger")}>
          {soldOut ? "Out of stock" : p.stock !== null && p.stock <= 10 ? `Only ${p.stock} left` : `${p.isPhysical ? "Ready for pickup" : "Available now"}, ${plural(p.variants.length, "option")}`}
        </p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <span className="num text-h-md font-bold">{formatIdr(v.price)}</span>
          <span className="flex gap-2">
            <Button variant={wifi ? "ghost" : "outline"} size="icon" disabled={soldOut} aria-label={`Add ${p.name} to cart`} className={cn(wifi && "on-dark border border-white/40 text-white hover:bg-white/15 hover:text-white")}
              onClick={() => { addToCart(p, v.id); setAdded(true); setTimeout(() => setAdded(false), 1500); }}>{added ? <Check className="size-4.5" /> : <Plus className="size-4.5" />}</Button>
            <Button asChild variant={wifi ? "yellow" : "primary"} size="md" className="h-10"><Link href={href}>View plan</Link></Button>
          </span>
        </div>
      </div>
    </article>
  );
}
