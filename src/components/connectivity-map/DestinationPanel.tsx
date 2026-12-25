"use client";
import { domAnimation, LazyMotion } from "framer-motion";
import * as m from "framer-motion/m";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form";
import { Flag } from "@/components/ui/media";
import { formatUsd, plural } from "@/lib/utils";
import type { MapDestination } from "./map-types";

interface Props { destination: MapDestination; all: MapDestination[]; onSelect: (code: string) => void }

export function DestinationPanel({ destination: d, all, onSelect }: Props) {
  return (
    <aside aria-label="Selected destination" data-testid="map-panel" className="flex min-w-0 flex-col">
      <Select aria-label="Jump to a destination" value={d.code} onChange={(e) => onSelect(e.target.value)}>
        {all.map((x) => <option key={x.code} value={x.code}>{x.name}</option>)}
      </Select>
      <LazyMotion features={domAnimation} strict>
        <div aria-live="polite" className="flex flex-1 flex-col"><m.div key={d.code} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.16 }} className="mt-4 flex flex-1 flex-col">
          <div className="rounded-t-lg bg-yellow p-5 text-navy">
            <h3 className="flex items-center gap-2.5 text-h-md font-bold"><Flag code={d.code} className="h-4.5 w-auto" />{d.name}</h3>
            <p className="mt-0.5 text-sm">{d.capital ? `${d.capital}, ` : ""}{d.region}{d.isDemo && ". Demo destination"}</p>
            <p className="mt-5 text-sm">{plural(d.productCount, "plan")} from <span className="num block text-display-md font-bold leading-none tracking-tight">{d.startingPrice !== null ? formatUsd(d.startingPrice) : "n/a"}</span></p>
          </div>
          <div className="flex flex-1 flex-col rounded-b-lg border border-t-0 bg-surface p-5">
            <ul className="divide-y divide-line">
              {d.plans.slice(0, 3).map((p) => (
                <li key={p.slug}><Link href={`/products/${p.slug}`} className="flex items-baseline justify-between gap-3 py-2.5 text-sm hover:text-link"><span className="truncate">{p.name}</span><span className="num shrink-0 font-semibold">{formatUsd(p.price)}</span></Link></li>
              ))}
            </ul>
            {d.networkProvider && <p className="mt-2 text-[13px] text-fg-3">Network (demo data): {d.networkProvider}{d.networkType ? `, ${d.networkType}` : ""}</p>}
            <div className="mt-auto pt-5"><Button asChild className="w-full"><Link href={`/destinations/${d.code.toLowerCase()}`}>Explore plans <ArrowRight className="size-4" /></Link></Button></div>
          </div>
        </m.div></div>
      </LazyMotion>
    </aside>
  );
}
