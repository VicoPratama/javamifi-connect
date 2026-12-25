import { cn, formatIdr } from "@/lib/utils";
import { HUB, LABEL_SIDE, NUDGE } from "./map-data";
import type { MapDestination } from "./map-types";

interface Props {
  destinations: MapDestination[];
  selected: string;
  hovered: string | null;
  showLabels: boolean;
  animated: boolean;
  onHover: (code: string | null) => void;
  onSelect: (code: string) => void;
}
const SIDE = { left: "right-full mr-0.5 top-1/2 -translate-y-1/2", right: "left-full ml-0.5 top-1/2 -translate-y-1/2", bottom: "top-full -mt-0.5 left-1/2 -translate-x-1/2" };
const label = (d: MapDestination) => (d.code === HUB ? "Jakarta hub" : d.name === "United Arab Emirates" ? "UAE" : d.name);

export function DestinationMarkers({ destinations, selected, hovered, showLabels, animated, onHover, onSelect }: Props) {
  return destinations.map((d) => {
    const isSelected = d.code === selected;
    const [nx, ny] = NUDGE[d.code] ?? [0, 0];
    const active = isSelected || d.code === hovered;
    return (
      <button
        key={d.code} type="button" data-code={d.code} aria-pressed={isSelected}
        aria-label={`${label(d)}${label(d) === d.name ? "" : `, ${d.name}`}${d.startingPrice ? `, plans from ${formatIdr(d.startingPrice)}` : ""}`}
        onClick={() => onSelect(d.code)} onMouseEnter={() => onHover(d.code)} onMouseLeave={() => onHover(null)} onFocus={() => onHover(d.code)} onBlur={() => onHover(null)}
        className={cn("absolute -left-3.25 -top-3.25 grid size-6.5 place-items-center rounded-full", active && "z-10")}
        style={{ transform: `translate(calc(var(--x) + var(--k) * ${d.x}px + ${nx}px), calc(var(--y) + var(--k) * ${d.y}px + ${ny}px))` }}
      >
        {animated && (isSelected || d.code === HUB) && <span aria-hidden className={cn("absolute size-4 animate-beacon rounded-full", isSelected ? "bg-yellow" : "bg-[var(--map-node)]")} />}
        <span aria-hidden className={cn("relative rounded-full border-2 transition-[width,height] duration-150", active ? "size-4 border-navy bg-yellow" : "size-3 border-[var(--map-sea)] bg-[var(--map-node)]")} />
        {(showLabels || active) && <span aria-hidden className={cn("map-label pointer-events-none absolute whitespace-nowrap text-[13px] leading-none", active ? "font-bold" : "font-semibold", SIDE[LABEL_SIDE[d.code] ?? "right"])}>{label(d)}</span>}
        {d.code === hovered && (
          <span role="tooltip" className="pointer-events-none absolute bottom-full mb-1.5 whitespace-nowrap rounded-md bg-navy px-2.5 py-1.5 text-[13px] leading-none text-white">
            {d.name}{d.startingPrice !== null && <> from {formatIdr(d.startingPrice)}</>}
          </span>
        )}
      </button>
    );
  });
}
