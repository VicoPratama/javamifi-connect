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
  const multi = p.destinations.length > 1;
  return (
    <article data-testid="product-card" className="flex flex-col rounded-xl border bg-surface p-2 transition-shadow duration-200 hover:shadow-lift">
      <Link href={href} tabIndex={-1} aria-hidden className="relative block h-44 overflow-hidden rounded-lg bg-surface-3">
        <Media src={p.imageUrl} alt="" fill sizes="(min-width:1280px) 460px, (min-width:640px) 50vw, 100vw" className="object-cover" />
        <span className="absolute left-2 top-2 flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[13px] font-semibold leading-none text-navy">{!multi && p.destinations[0] && <Flag code={p.destinations[0].code} />}{destinationLabel(p)}</span>
        {p.badge && <Badge tone="yellow" className="absolute bottom-2 left-2">{p.badge}</Badge>}
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-title font-extrabold"><Link href={href} className="hover:text-link">{p.name}</Link></h3>
        <p className="mt-0.5 text-sm text-fg-2">{p.tagline}</p>
        <p className="mt-3 text-sm"><span className="font-bold">{formatData(v.dataGb)}</span> for {formatDays(v.validityDays)}{p.networkType && `, ${p.networkType}`}</p>
        <p className={cn("text-[13px] text-fg-2", soldOut && "font-semibold text-danger")}>
          {soldOut ? "Out of stock" : p.stock !== null && p.stock <= 10 ? `Only ${p.stock} left` : `${p.isPhysical ? "Ready for pickup" : "Available now"}, ${plural(p.variants.length, "option")}`}
        </p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <span className="num text-h-sm font-bold text-link">{formatIdr(v.price)}</span>
          <span className="flex gap-2">
            <Button variant="soft" size="icon" disabled={soldOut} aria-label={`Add ${p.name} to cart`}
              onClick={() => { addToCart(p, v.id); setAdded(true); setTimeout(() => setAdded(false), 1500); }}>{added ? <Check className="size-4.5" /> : <Plus className="size-4.5" />}</Button>
            <Button asChild className="h-10"><Link href={href}>View plan</Link></Button>
          </span>
        </div>
      </div>
    </article>
  );
}
