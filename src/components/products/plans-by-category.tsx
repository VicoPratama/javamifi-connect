"use client";
import { useState } from "react";
import { Segmented } from "@/components/ui/segmented";
import type { Product } from "@/types";
import { ProductCard } from "./product-card";

const ORDER = ["esim", "pocket-wifi", "travel-sim"];
const rank = (slug: string) => (ORDER.includes(slug) ? ORDER.indexOf(slug) : ORDER.length);

/** One grid, grouped eSIM → Pocket WiFi → Travel SIM, with a filter for each type on sale. */
export function PlansByCategory({ products, destination }: { products: Product[]; destination: string }) {
  const [category, setCategory] = useState("all");
  const sorted = [...products].sort((a, b) => rank(a.categorySlug) - rank(b.categorySlug) || a.destinations.length - b.destinations.length);
  const categories = [...new Map(sorted.map((p) => [p.categorySlug, p.categoryName]))];
  const shown = category === "all" ? sorted : sorted.filter((p) => p.categorySlug === category);
  return (
    <section aria-labelledby="plans" className="scroll-mt-20 pt-12 lg:pt-16">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h2 id="plans" className="text-h-lg font-bold">Plans for {destination}</h2>
        {categories.length > 1 && (
          <div className="-mx-4 max-w-[100vw] overflow-x-auto px-4 scrollbar-none sm:mx-0 sm:px-0">
            <Segmented label="Plan type" value={category} onChange={setCategory} options={[{ value: "all", label: "All" }, ...categories.map(([value, label]) => ({ value, label }))]} />
          </div>
        )}
      </div>
      <div className="border-t-2 border-fg">{shown.map((p) => <ProductCard key={p.id} product={p} />)}</div>
    </section>
  );
}
