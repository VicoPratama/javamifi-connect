"use client";
import Link from "next/link";
import { useState } from "react";
import { addToCart } from "@/components/products/product-card";
import { PlanArt } from "@/components/products/plan-art";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { formatUsd } from "@/lib/utils";
import { defaultVariant, destinationLabel, resolveVariant } from "@/lib/utils/product";
import type { Product } from "@/types";

const DAYS = [{ value: "7", label: "7 days" }, { value: "15", label: "15 days" }, { value: "30", label: "30 days" }];

export function FeaturedPlans({ products }: { products: Product[] }) {
  const [days, setDays] = useState("7");
  if (!products.length) return null;
  return (
    <section aria-labelledby="plans" className="border-t bg-surface-2 py-16 dark:bg-surface lg:py-24">
      <div className="page">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 id="plans" className="text-h-lg font-bold lg:text-display-md">Good first picks</h2>
          <Segmented label="Trip length" value={days} onChange={setDays} options={DAYS} />
        </div>
        <div className="mt-9 grid gap-x-8 gap-y-12 md:grid-cols-3">
          {products.slice(0, 3).map((p) => {
            const v = resolveVariant(p.variants, defaultVariant(p).dataGb, Number(days)) ?? defaultVariant(p);
            return (
              <article key={p.id} className="flex flex-col">
                <PlanArt category={p.categorySlug} imageUrl={p.imageUrl} place={destinationLabel(p)} dataGb={v.dataGb} days={v.validityDays} />
                <div className="mt-5 flex items-baseline justify-between gap-4">
                  <h3 className="text-h-sm font-bold"><Link href={`/products/${p.slug}?variant=${v.id}`} className="hover:text-link">{p.name}</Link></h3>
                  <span className="num text-h-md font-bold">{formatUsd(v.price)}</span>
                </div>
                <p className="mt-1 text-fg-2">{p.features.slice(0, 2).join(". ")}.</p>
                {p.networkType && <p className="mt-1 text-[13px] text-fg-3">{[p.networkProvider, p.networkType].filter(Boolean).join(", ")} (demo data)</p>}
                <div className="mt-auto flex gap-3 pt-5">
                  <Button disabled={p.stock === 0} onClick={() => addToCart(p, v.id)} aria-label={`Add to cart: ${p.name}`}>Add to cart</Button>
                  <Button asChild variant="outline"><Link href={`/products/${p.slug}?variant=${v.id}`} aria-label={`Details: ${p.name}`}>Details</Link></Button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
