"use client";
import { ArrowRight, CardSim, Plus, QrCode, Router } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { PocketWifiArt } from "@/components/products/product-art";
import { addToCart } from "@/components/products/product-card";
import { Button } from "@/components/ui/button";
import { Flag, Media } from "@/components/ui/media";
import { Segmented } from "@/components/ui/segmented";
import { formatData, formatDays, formatIdr } from "@/lib/utils";
import { defaultVariant, destinationLabel, resolveVariant } from "@/lib/utils/product";
import type { Product } from "@/types";

const TYPES = [
  { value: "esim", label: <><QrCode className="size-4" />eSIM</> },
  { value: "pocket-wifi", label: <><Router className="size-4" />Pocket WiFi</> },
  { value: "travel-sim", label: <><CardSim className="size-4" />Travel SIM</> },
];
const DAYS = [{ value: "7", label: "7 days" }, { value: "15", label: "15 days" }, { value: "30", label: "30 days" }];

/** `photos` maps a destination code to its picture, so every plan shows the place it is for. */
export function FeaturedPlans({ products, photos }: { products: Product[]; photos: Record<string, string> }) {
  const [type, setType] = useState("esim");
  const [days, setDays] = useState("7");
  const shown = products.filter((p) => p.categorySlug === type && p.variants.length > 0).sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured)).slice(0, 8);
  if (!products.length) return null;
  return (
    <section className="bg-surface py-18 lg:py-24">
      <div className="page">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <h2 className="text-h-lg font-normal lg:text-display-md">Popular plans, <span className="font-extrabold">priced for your trip</span></h2>
          <Button asChild variant="outline"><Link href={`/products?category=${type}`}>All plans <ArrowRight className="size-4" /></Link></Button>
        </div>
        <div className="mb-8 mt-6 flex flex-wrap items-center justify-between gap-4">
          <div className="-mx-1 max-w-full overflow-x-auto px-1 scrollbar-none"><Segmented label="Plan type" value={type} onChange={setType} options={TYPES} /></div>
          <Segmented label="Days" value={days} onChange={setDays} options={DAYS} />
        </div>
        <ul className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 scrollbar-none sm:mx-0 sm:grid sm:grid-cols-2 sm:px-0 lg:grid-cols-4 lg:gap-5">
          {shown.map((p) => {
            const v = resolveVariant(p.variants, defaultVariant(p).dataGb, Number(days)) ?? defaultVariant(p);
            const place = p.destinations.find((d) => d.isPrimary) ?? p.destinations[0];
            const single = p.destinations.length === 1;
            const href = `/products/${p.slug}?variant=${v.id}`;
            return (
              <li key={p.id} className="flex w-70 shrink-0 snap-start sm:w-auto">
                <article className="group relative flex w-full flex-col rounded-xl border bg-surface p-2 transition-shadow duration-200 hover:shadow-lift">
                  <div className="relative h-40 overflow-hidden rounded-lg bg-surface-3">
                    <Media src={photos[place?.code] ?? p.imageUrl} alt={place ? `${place.name}, ${p.categoryName}` : p.name} fill sizes="(min-width:1024px) 300px, (min-width:640px) 50vw, 280px" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                    <span className="absolute left-2 top-2 flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[13px] font-semibold leading-none text-navy">{single && <Flag code={place.code} />}{destinationLabel(p).length > 24 ? `${p.destinations.length} countries` : destinationLabel(p)}</span>
                    {type === "pocket-wifi" && <PocketWifiArt label={single ? place.name.slice(0, 11) : "Global"} className="absolute -bottom-7 right-3 h-32 rotate-6" />}
                  </div>
                  <div className="flex flex-1 flex-col p-3 pt-4">
                    <h3 className="text-base font-bold leading-snug"><Link href={href} className="after:absolute after:inset-0 after:rounded-xl">{p.name}</Link></h3>
                    <p className="mt-1 text-sm text-fg-2">{formatData(v.dataGb)} for {formatDays(v.validityDays)}</p>
                    <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                      <span className="num text-h-sm font-bold text-link">{formatIdr(v.price)}</span>
                      <Button variant="soft" size="icon" className="relative z-10 rounded-full" disabled={p.stock === 0} aria-label={`Add to cart: ${p.name}`} onClick={() => addToCart(p, v.id)}><Plus className="size-4.5" /></Button>
                    </div>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
