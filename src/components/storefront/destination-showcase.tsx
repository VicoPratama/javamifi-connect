"use client";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Flag, Media } from "@/components/ui/media";
import { cn, formatUsd } from "@/lib/utils";

export interface BoardRow { code: string; name: string; capital: string | null; headline: string; imageUrl: string; network: string | null; prices: Record<string, number | null> }
const COLUMNS = [["esim", "eSIM"], ["pocket-wifi", "Pocket WiFi"], ["travel-sim", "Travel SIM"]] as const;
const GRID = "grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-center gap-x-4 sm:grid-cols-[4.5rem_minmax(0,1fr)_repeat(3,5.5rem)] lg:grid-cols-[minmax(0,1fr)_repeat(3,5.75rem)]";

/** Price board: every destination on one screen, with a photo that follows the row in focus. */
export function DestinationShowcase({ rows }: { rows: BoardRow[] }) {
  const [code, setCode] = useState(rows[0]?.code);
  const active = rows.find((r) => r.code === code) ?? rows[0];
  if (!active) return null;
  return (
    <section aria-labelledby="board" className="page grid gap-10 py-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14 lg:py-24">
      <div className="hidden lg:block">
        <figure className="sticky top-24">
          <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-surface-3">
            <Media key={active.code} src={active.imageUrl} alt={active.name} fill sizes="520px" className="animate-fade object-cover" />
          </div>
          <figcaption className="mt-4 flex items-baseline justify-between gap-6"><span className="text-title font-bold">{active.headline}</span>{active.network && <span className="shrink-0 text-right text-[13px] text-fg-3">{active.network} (demo)</span>}</figcaption>
        </figure>
      </div>
      <div className="min-w-0">
        <h2 id="board" className="text-h-lg font-bold lg:text-display-md">Prices by destination</h2>
        <p className="mt-3 max-w-lg text-base text-fg-2">Lowest price for each way to connect. Open a country to see every data size and length.</p>
        <div className={cn(GRID, "mt-8 lg:px-3 border-b-2 border-fg pb-2 text-[13px] font-semibold text-fg-2 max-sm:hidden")}>
          <span className="sm:max-lg:col-span-2">Destination</span>{COLUMNS.map(([k, l]) => <span key={k} className="text-right">{l}</span>)}
        </div>
        <ul className="max-sm:mt-6 max-sm:border-t">
          {rows.map((r) => {
            const low = Math.min(...Object.values(r.prices).filter((p): p is number => p !== null));
            return (
              <li key={r.code} className="border-b">
                <Link href={`/destinations/${r.code.toLowerCase()}`} onMouseEnter={() => setCode(r.code)} onFocus={() => setCode(r.code)}
                  className={cn(GRID, "group py-3 lg:px-3 lg:py-3.5", r.code === active.code && "lg:bg-surface-2")}>
                  <span className="relative block h-13 overflow-hidden rounded-md bg-surface-3 lg:hidden"><Media src={r.imageUrl} alt="" fill sizes="72px" className="object-cover" /></span>
                  <span className="flex min-w-0 items-center gap-3">
                    <Flag code={r.code} className="h-3.5 w-auto max-sm:hidden" />
                    <span className="truncate text-title font-bold group-hover:text-link">{r.name}</span>
                  </span>
                  {COLUMNS.map(([k, l]) => (
                    <span key={k} className="num text-right text-base max-sm:hidden">
                      <span className="sr-only">{l} </span>{r.prices[k] === null ? <span className="text-fg-3">–<span className="sr-only">not sold</span></span> : <span className={cn(r.prices[k] === low && "font-bold")}>{formatUsd(r.prices[k])}</span>}
                    </span>
                  ))}
                  <span className="num text-right font-bold sm:hidden"><span className="block text-xs font-normal text-fg-3">from</span>{formatUsd(low)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        <Link href="/destinations" className="group mt-6 inline-flex items-center gap-2 font-semibold text-link">Browse destinations with photos <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden /></Link>
      </div>
    </section>
  );
}
