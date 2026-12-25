"use client";
import { LayoutGrid, Map as MapIcon, SearchX } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { WorldMap } from "@/components/connectivity-map/WorldMap";
import { RegionFilters } from "@/components/connectivity-map/RegionFilters";
import type { MapDestination, RegionFilter } from "@/components/connectivity-map/map-types";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { Input } from "@/components/ui/form";
import { Flag, Media } from "@/components/ui/media";
import { Segmented } from "@/components/ui/segmented";
import { cn, formatUsd, plural } from "@/lib/utils";
import type { Destination } from "@/types";

const CATEGORY = { esim: "eSIM", "pocket-wifi": "Pocket WiFi", "travel-sim": "Travel SIM" } as Record<string, string>;

export function DestinationCard({ d, wide }: { d: Destination; wide?: boolean }) {
  return (
    <Link href={`/destinations/${d.code.toLowerCase()}`} data-testid="destination-card" className={cn("group block", wide && "sm:col-span-2")}>
      <span className={cn("relative block overflow-hidden rounded-lg bg-surface-3", wide ? "aspect-[3/2] sm:aspect-auto sm:h-80" : "aspect-[3/2] sm:aspect-auto sm:h-64 lg:h-80")}>
        <Media src={d.imageUrl} alt={`${d.name}, ${d.region}`} fill sizes={wide ? "(min-width:1024px) 820px, 100vw" : "(min-width:1024px) 500px, (min-width:640px) max(50vw, 400px), 100vw"} className="object-cover transition-transform duration-500 ease-out-soft group-hover:scale-[1.03]" />
      </span>
      <span className="mt-3.5 flex items-baseline justify-between gap-4">
        <span className="flex items-center gap-2.5 text-h-sm font-bold group-hover:text-link"><Flag code={d.code} className="h-3.5 w-auto" />{d.name}</span>
        {d.startingPrice !== null && <span className="shrink-0 text-fg-2">from <span className="num text-title font-bold text-fg">{formatUsd(d.startingPrice)}</span></span>}
      </span>
      <span className="mt-0.5 block text-fg-2">{d.categories.map((c) => CATEGORY[c] ?? c).join(", ")}</span>
      <span className="block text-[13px] text-fg-3">Network (demo): {d.networkProvider ?? "to be confirmed"}</span>
    </Link>
  );
}

export function DestinationExplorer({ destinations, map, initialView }: { destinations: Destination[]; map: MapDestination[]; initialView: "list" | "map" }) {
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState<RegionFilter>("All");
  const [view, setView] = useState<"list" | "map">(initialView);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return destinations.filter((d) => (region === "All" || d.region === region) && (!q || `${d.name} ${d.code} ${d.capital ?? ""} ${d.cities.join(" ")}`.toLowerCase().includes(q)));
  }, [destinations, query, region]);

  return (
    <div className="page py-8 lg:pb-24">
      <div className="mb-4 flex flex-wrap items-center gap-4">
        {view === "list" && (
          <>
            <Input type="search" aria-label="Search destinations" placeholder="Search a country or city" value={query} onChange={(e) => setQuery(e.target.value)} className="w-full sm:w-72" />
          </>
        )}
        <Segmented label="View" value={view} onChange={setView} className="ml-auto" options={[{ value: "list", label: <><LayoutGrid className="size-4" />List</> }, { value: "map", label: <><MapIcon className="size-4" />Map</> }]} />
      </div>
      {view === "list" && <RegionFilters value={region} onChange={setRegion} destinations={destinations} className="mb-8 border-b" />}
      {view === "map" ? <WorldMap destinations={map} initialCode="JP" /> : (
        <>
          <p role="status" className="sr-only">{plural(shown.length, "destination")}</p>
          {shown.length ? (
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{shown.map((d, i) => <DestinationCard key={d.code} d={d} wide={shown.length > 3 && i === 0} />)}</div>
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
