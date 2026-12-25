"use client";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Flag } from "@/components/ui/media";
import { cn, formatIdr, plural } from "@/lib/utils";
import type { MapDestination } from "./map-types";


export function DestinationPanel({ destination: d }: { destination: MapDestination }) {
  return (
    <aside aria-label="Selected destination" data-testid="map-panel" className="flex min-w-0 flex-col gap-4">
      <div aria-live="polite" className="overflow-hidden rounded-xl bg-deep text-white">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={d.code} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }} className="p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-2.5 font-display text-h-md font-bold"><Flag code={d.code} className="h-5 w-auto rounded-[3px]" />{d.name}</h3>
                <p className="mt-1 text-sm text-ice">{d.region}{d.capital ? `, capital ${d.capital}` : ""}</p>
              </div>
              {d.isDemo && <Badge tone="navy">Demo</Badge>}
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-4 border-y border-white/20 py-4">
              <div><dt className="text-[13px] text-ice">Plans from</dt><dd className="num text-h-md font-bold text-yellow">{d.startingPrice !== null ? formatIdr(d.startingPrice) : "n/a"}</dd></div>
              <div><dt className="text-[13px] text-ice">Available</dt><dd className="num text-h-md font-bold">{plural(d.productCount, "plan")}</dd></div>
              {d.networkProvider && <div className="col-span-2"><dt className="text-[13px] text-ice">Network (demo data)</dt><dd className="font-semibold">{d.networkProvider}{d.networkType ? `, ${d.networkType}` : ""}</dd></div>}
            </dl>
            <ul className="mt-2">
              {d.plans.slice(0, 3).map((p) => (
                <li key={p.slug}>
                  <Link href={`/products/${p.slug}`} className="on-dark -mx-2 flex items-center justify-between gap-3 rounded-md px-2 py-2 text-sm transition-colors hover:bg-white/10">
                    <span className="truncate">{p.name}</span><span className="num shrink-0 text-ice">{formatIdr(p.price)}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Button asChild variant="yellow" className="mt-4 w-full"><Link href={`/destinations/${d.code.toLowerCase()}`}>Explore plans <ArrowRight className="size-4" /></Link></Button>
          </motion.div>
        </AnimatePresence>
      </div>
    </aside>
  );
}

/** One button per destination, for people who would rather not aim at the map. */
export function DestinationChips({ destinations, selected, onSelect }: { destinations: MapDestination[]; selected: string; onSelect: (code: string) => void }) {
  return (
    <div role="group" aria-label="Choose a destination" className="mt-4 flex gap-2 overflow-x-auto pb-1 scrollbar-none lg:flex-wrap">
      {destinations.map((x) => (
        <button key={x.code} type="button" aria-pressed={x.code === selected} onClick={() => onSelect(x.code)}
          className={cn("flex h-9 shrink-0 items-center gap-2 rounded-full border bg-surface px-3 text-[13px] font-semibold text-fg-2 transition-colors hover:border-primary hover:text-fg", x.code === selected && "border-primary bg-primary-soft text-on-primary-soft")}>
          <Flag code={x.code} className="h-3 w-auto rounded-[1px]" />{x.name}
        </button>
      ))}
    </div>
  );
}
