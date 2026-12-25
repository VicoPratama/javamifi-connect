"use client";
import { ArrowRight, CircleCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Media } from "@/components/ui/media";
import { Segmented } from "@/components/ui/segmented";
import { cn, formatData, formatDays, formatIdr } from "@/lib/utils";
import { defaultVariant, destinationLabel, resolveVariant } from "@/lib/utils/product";
import type { Product } from "@/types";

const DAYS = [{ value: "7", label: "7 days" }, { value: "15", label: "15 days" }, { value: "30", label: "30 days" }];
const LOOK = [
  { card: "border bg-surface", data: "text-link", sub: "text-fg-2", check: "text-success", button: "primary" },
  { card: "bg-deep text-white lg:-my-4", data: "text-white", sub: "text-ice", check: "text-yellow", button: "yellow" },
  { card: "bg-surface-3", data: "text-fg", sub: "text-fg-2", check: "text-success", button: "navy" },
] as const;

export function FeaturedPlans({ products }: { products: Product[] }) {
  const [days, setDays] = useState("15");
  if (!products.length) return null;
  return (
    <section className="border-y bg-surface py-20 dark:bg-canvas lg:py-28">
      <div className="page">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6 lg:mb-14">
          <div>
            <h2 className="text-h-lg font-bold lg:text-display-md">Plans travelers start with</h2>
            <p className="mt-3 max-w-lg text-base text-fg-2">Solo with a recent phone, or sharing with the whole group. Set your trip length and compare.</p>
          </div>
          <Segmented label="Trip length" value={days} onChange={setDays} options={DAYS} />
        </div>
        <div className="grid items-stretch gap-6 lg:grid-cols-3">
          {products.slice(0, 3).map((p, i) => {
            const look = LOOK[i % 3];
            const v = resolveVariant(p.variants, defaultVariant(p).dataGb, Number(days)) ?? defaultVariant(p);
            const photo = p.categorySlug === "pocket-wifi";
            return (
              <article key={p.id} className={cn("flex flex-col overflow-hidden rounded-xl", look.card)}>
                {photo && (
                  <div className="relative h-40">
                    <Media src={p.imageUrl} alt="Pocket WiFi hotspot device" fill sizes="(min-width:1024px) 420px, 100vw" className="object-cover object-[50%_60%]" />
                    <div className="absolute inset-0 bg-linear-to-t from-deep to-transparent to-60%" />
                  </div>
                )}
                <div className="flex flex-1 flex-col p-7">
                  <div className="flex items-center justify-between gap-3">
                    {p.badge && <Badge tone={i === 2 ? "white" : "yellow"}>{p.badge}</Badge>}
                    {p.networkType && <span className={cn("num text-[13px]", look.sub)}>{p.networkType} demo label</span>}
                  </div>
                  <p className={cn("num mt-6 text-display-md font-bold tracking-tight", look.data)}>{formatData(v.dataGb)}</p>
                  <h3 className="mt-1 text-h-sm font-bold">{p.name}</h3>
                  <p className={cn("text-sm", look.sub)}>{formatDays(v.validityDays)}, {destinationLabel(p)}</p>
                  <ul className="mt-6 grid gap-2.5 text-sm">
                    {p.features.slice(0, 3).map((f) => <li key={f} className="flex gap-2.5"><CircleCheck className={cn("mt-0.5 size-4.5 shrink-0", look.check)} aria-hidden />{f}</li>)}
                  </ul>
                  <div className="mt-auto flex items-center justify-between gap-4 pt-8">
                    <span className="num text-h-md font-bold">{formatIdr(v.price)}</span>
                    <Button asChild variant={look.button}><Link href={`/products/${p.slug}?variant=${v.id}`} aria-label={`View plan: ${p.name}`}>View plan <ArrowRight className="size-4" /></Link></Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
