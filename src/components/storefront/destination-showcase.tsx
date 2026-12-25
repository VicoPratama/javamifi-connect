import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Media } from "@/components/ui/media";
import { cn, formatUsd } from "@/lib/utils";
import type { Destination } from "@/types";

const href = (d: Destination) => `/destinations/${d.code.toLowerCase()}`;

function Price({ value }: { value: number | null }) {
  if (value === null) return null;
  return <span className="shrink-0 rounded-md border border-yellow/40 bg-navy/85 px-4 py-2 text-right text-xs text-ice">From<span className="num block text-h-sm font-bold text-yellow">{formatUsd(value)}</span></span>;
}

function Feature({ d, className, sizes }: { d: Destination; className?: string; sizes: string }) {
  return (
    <Link href={href(d)} className={cn("on-dark group relative isolate flex overflow-hidden rounded-xl text-white", className)}>
      <Media src={d.imageUrl} alt={`${d.name}, ${d.region}`} fill sizes={sizes} className="-z-10 object-cover transition-transform duration-700 ease-out-soft group-hover:scale-[1.03]" />
      <span aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-navy/95 via-navy/35 to-transparent md:bg-linear-to-tr" />
      <span className="mt-auto flex w-full flex-wrap items-end justify-between gap-4 p-6 sm:p-8">
        <span className="max-w-lg">
          <span className="block font-display text-display-md font-bold">{d.name}</span>
          <span className="mt-1 block text-ice">{d.headline}</span>
        </span>
        <Price value={d.startingPrice} />
      </span>
    </Link>
  );
}

/** Editorial layout: one lead story, a row of four, one panorama. Order follows the CMS. */
export function DestinationShowcase({ destinations, total }: { destinations: Destination[]; total: number }) {
  const [lead, ...rest] = destinations;
  if (!lead) return null;
  const row = rest.slice(0, 4);
  const wide = rest[4];
  return (
    <section className="py-20 lg:py-28">
      <div className="page grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="flex flex-col justify-between gap-8 lg:col-span-5">
          <div>
            <p className="num text-[5.5rem] font-bold leading-none tracking-tighter text-link lg:text-[7rem]">{total}</p>
            <h2 className="mt-3 max-w-sm text-h-lg font-bold">destinations, ready before you land</h2>
            <p className="mt-4 max-w-md text-base text-fg-2">Pick where you are going and see every eSIM, Pocket WiFi and Travel SIM plan we have for it, side by side.</p>
          </div>
          <Link href="/destinations" className="group flex items-center gap-2 border-t pt-5 font-semibold text-link">
            Explore all destinations <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
        <Feature d={lead} className="min-h-96 lg:col-span-7" sizes="(min-width:1024px) 900px, max(100vw, 640px)" />
        {row.length > 0 && (
          <div className="-mx-4 flex snap-x gap-5 overflow-x-auto px-4 scrollbar-none sm:mx-0 sm:grid sm:grid-cols-2 sm:px-0 lg:col-span-12 lg:grid-cols-4">
            {row.map((d) => (
              <Link key={d.code} href={href(d)} className="group w-64 shrink-0 snap-start overflow-hidden rounded-lg border bg-surface transition-shadow hover:shadow-lift sm:w-auto">
                <span className="relative block h-44 overflow-hidden">
                  <Media src={d.imageUrl} alt={`${d.name}, ${d.region}`} fill sizes="(min-width:1024px) 320px, max(50vw, 280px)" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                  <Badge tone="navy" className="absolute left-3 top-3">{d.region}</Badge>
                </span>
                <span className="flex items-end justify-between gap-3 p-5">
                  <span className="min-w-0"><span className="block font-display text-title font-bold">{d.name}</span><span className="block truncate text-[13px] text-fg-3">{d.networkProvider ?? d.capital}</span></span>
                  {d.startingPrice !== null && <span className="shrink-0 text-right text-xs text-fg-3">From<span className="num block text-base font-bold text-link">{formatUsd(d.startingPrice)}</span></span>}
                </span>
              </Link>
            ))}
          </div>
        )}
        {wide && <Feature d={wide} className="min-h-60 lg:col-span-12" sizes="(min-width:1280px) 1232px, max(100vw, 420px)" />}
      </div>
    </section>
  );
}
