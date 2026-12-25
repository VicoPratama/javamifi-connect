"use client";
import { LayoutGrid, Map as MapIcon, SearchX } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { WorldMap } from "@/components/connectivity-map/WorldMap";
import type { MapDestination } from "@/components/connectivity-map/map-types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { Input } from "@/components/ui/form";
import { Flag, Media } from "@/components/ui/media";
import { Segmented } from "@/components/ui/segmented";
import { cn, formatIdr, plural } from "@/lib/utils";
import { REGIONS, type Destination } from "@/types";

const CATEGORY = { esim: "eSIM", "pocket-wifi": "Pocket WiFi", "travel-sim": "Travel SIM" } as Record<string, string>;

export function DestinationCard({ d }: { d: Destination }) {
  return (
    <Link href={`/destinations/${d.code.toLowerCase()}`} data-testid="destination-card" className="group flex flex-col overflow-hidden rounded-xl border bg-surface transition-shadow duration-200 hover:shadow-lift">
      <span className="relative block h-52 overflow-hidden bg-surface-3">
        <Media src={d.imageUrl} alt={`${d.name}, ${d.region}`} fill sizes="(min-width:1024px) 400px, (min-width:640px) 50vw, 100vw" className="object-cover transition-transform duration-500 ease-out-soft group-hover:scale-[1.04]" />
        <span className="absolute inset-0 bg-linear-to-t from-navy/85 via-transparent to-transparent" />
        {d.isPopular && <Badge tone="yellow" className="absolute left-4 top-4">Popular</Badge>}
        <span className="absolute inset-x-5 bottom-4 flex items-center gap-2.5 text-white"><Flag code={d.code} className="h-4.5 w-auto rounded-[3px]" /><span className="font-display text-h-md font-bold">{d.name}</span></span>
      </span>
      <span className="flex flex-1 flex-col p-5">
        <span className="text-fg-2">{d.headline}</span>
        <span className="mt-4 flex flex-wrap gap-1.5">{d.categories.map((c) => <Badge key={c}>{CATEGORY[c] ?? c}</Badge>)}</span>
        <span className="mt-auto flex items-end justify-between gap-4 pt-5">
          <span className="min-w-0 text-[13px] text-fg-3"><span className="block">Network (demo)</span><span className="block truncate font-semibold text-fg">{d.networkProvider ?? "To be confirmed"}</span></span>
          {d.startingPrice !== null && <span className="shrink-0 text-right text-[13px] text-fg-3">From<span className="num block text-h-sm font-bold leading-tight text-link">{formatIdr(d.startingPrice)}</span></span>}
        </span>
      </span>
    </Link>
  );
}

export function DestinationExplorer({ destinations, map, initialView }: { destinations: Destination[]; map: MapDestination[]; initialView: "list" | "map" }) {
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState<string>("All");
  const [view, setView] = useState<"list" | "map">(initialView);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return destinations.filter((d) => (region === "All" || d.region === region) && (!q || `${d.name} ${d.code} ${d.capital ?? ""} ${d.cities.join(" ")}`.toLowerCase().includes(q)));
  }, [destinations, query, region]);

  return (
    <div className="page py-10 lg:py-14">
      <div className="mb-8 flex flex-wrap items-center gap-4">
        {view === "list" && (
          <>
            <Input type="search" aria-label="Search destinations" placeholder="Search a country or city" value={query} onChange={(e) => setQuery(e.target.value)} className="w-full sm:w-72" />
            <div role="group" aria-label="Filter by region" className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 scrollbar-none sm:mx-0 sm:flex-wrap sm:px-0">
              {["All", ...REGIONS].map((r) => (
                <button key={r} type="button" aria-pressed={region === r} onClick={() => setRegion(r)}
                  className={cn("h-10 shrink-0 rounded-full border bg-surface px-4 text-sm font-semibold text-fg-2 transition-colors hover:border-primary hover:text-fg", region === r && "border-primary bg-primary text-white hover:text-white")}>{r === "All" ? "All regions" : r}</button>
              ))}
            </div>
          </>
        )}
        <Segmented label="View" value={view} onChange={setView} className="ml-auto" options={[{ value: "list", label: <><LayoutGrid className="size-4" />List</> }, { value: "map", label: <><MapIcon className="size-4" />Map</> }]} />
      </div>
      {view === "map" ? <WorldMap destinations={map} initialCode="JP" /> : (
        <>
          <p role="status" className="mb-4 text-sm text-fg-2">{plural(shown.length, "destination")}</p>
          {shown.length ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{shown.map((d) => <DestinationCard key={d.code} d={d} />)}</div>
          ) : (
            <Empty icon={SearchX} title="No destination found" text="Try another spelling or region. We only list countries that have plans in the catalogue.">
              <Button onClick={() => { setQuery(""); setRegion("All"); }}>Show all destinations</Button>
            </Empty>
          )}
        </>
      )}
    </div>
  );
}
