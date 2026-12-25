"use client";
import { cn } from "@/lib/utils";
import { REGIONS } from "@/types";
import type { RegionFilter } from "./map-types";

interface Props { value: RegionFilter; onChange: (region: RegionFilter) => void; destinations: { region: string }[]; className?: string }

/** Tab-style region filter shared by the map and the destination list. */
export function RegionFilters({ value, onChange, destinations, className }: Props) {
  const options: RegionFilter[] = ["All", ...REGIONS];
  return (
    <div role="group" aria-label="Filter by region" className={cn("flex gap-6 overflow-x-auto scrollbar-none", className)}>
      {options.map((region) => {
        const count = region === "All" ? destinations.length : destinations.filter((d) => d.region === region).length;
        return (
          <button key={region} type="button" aria-pressed={value === region} disabled={!count} onClick={() => onChange(region)}
            className={cn("h-11 shrink-0 border-b-3 border-transparent text-[15px] font-semibold text-fg-2 transition-colors hover:text-fg focus-visible:-outline-offset-2 disabled:opacity-45", value === region && "border-yellow text-fg")}>
            {region === "All" ? "All regions" : region} <span className="num font-normal text-fg-3">{count}</span>
          </button>
        );
      })}
    </div>
  );
}
