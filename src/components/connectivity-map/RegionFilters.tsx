"use client";
import { cn } from "@/lib/utils";
import { REGIONS } from "@/types";
import type { MapDestination, RegionFilter } from "./map-types";

interface Props { value: RegionFilter; onChange: (region: RegionFilter) => void; destinations: Pick<MapDestination, "region">[]; className?: string }

export function RegionFilters({ value, onChange, destinations, className }: Props) {
  const options: RegionFilter[] = ["All", ...REGIONS];
  return (
    <div role="group" aria-label="Filter by region" className={cn("-mx-4 flex gap-2 overflow-x-auto px-4 py-0.5 scrollbar-none sm:mx-0 sm:flex-wrap sm:px-0", className)}>
      {options.map((region) => {
        const count = region === "All" ? destinations.length : destinations.filter((d) => d.region === region).length;
        return (
          <button key={region} type="button" aria-pressed={value === region} disabled={!count} onClick={() => onChange(region)}
            className={cn("h-10 shrink-0 rounded-full border bg-surface px-4 text-sm font-semibold text-fg transition-colors hover:border-primary disabled:opacity-45 disabled:hover:border-line", value === region && "border-primary bg-primary text-white")}>
            {region === "All" ? "All regions" : region}
          </button>
        );
      })}
    </div>
  );
}
