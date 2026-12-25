import { Marker } from "react-simple-maps";
import { formatUsd } from "@/lib/utils";
import { HUB, LABEL_SIDE } from "./map-data";
import type { MapDestination } from "./map-types";

interface Props {
  destinations: MapDestination[];
  selected: string;
  hovered: string | null;
  unit: number;
  showLabels: boolean;
  animated: boolean;
  onHover: (destination: MapDestination | null, element?: Element) => void;
  onSelect: (destination: MapDestination) => void;
}
const LABEL = {
  left: { x: -10, y: 4, anchor: "end" }, right: { x: 10, y: 4, anchor: "start" },
  top: { x: 0, y: -12, anchor: "middle" }, bottom: { x: 0, y: 19, anchor: "middle" },
} as const;

const markerLabel = (d: MapDestination) => (d.code === HUB ? "Jakarta hub" : d.name === "United Arab Emirates" ? "UAE" : d.name);

export function DestinationMarkers({ destinations, selected, hovered, unit, showLabels, animated, onHover, onSelect }: Props) {
  // The active marker is painted last so nothing covers it.
  const ordered = [...destinations].sort((a, b) => Number(a.code === selected) - Number(b.code === selected));
  return (
    <g>
      {ordered.map((d) => {
        const isSelected = d.code === selected;
        const isActive = isSelected || d.code === hovered;
        const label = LABEL[LABEL_SIDE[d.code] ?? "right"];
        return (
          <Marker
            key={d.code} coordinates={[d.longitude, d.latitude]} role="button" tabIndex={0} data-code={d.code}
            aria-label={`${markerLabel(d)}${markerLabel(d) === d.name ? "" : `, ${d.name}`}${d.startingPrice ? `, plans from ${formatUsd(d.startingPrice)}` : ""}`} aria-pressed={isSelected}
            className="group cursor-pointer outline-none"
            onClick={() => onSelect(d)}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(d); } }}
            onMouseEnter={(e) => onHover(d, e.currentTarget)} onMouseLeave={() => onHover(null)}
            onFocus={(e) => onHover(d, e.currentTarget)} onBlur={() => onHover(null)}
          >
            <g transform={`scale(${unit})`}>
              <circle r={13} fill="transparent" />
              <circle r={9} fill={isActive ? "#FFC928" : "var(--map-node)"} opacity={0.28} className={animated ? "animate-beacon" : undefined} style={{ transformOrigin: "0 0" }} />
              <circle r={14} fill="none" stroke="var(--ring)" strokeWidth={2} pointerEvents="none" className="opacity-0 group-focus-visible:opacity-100" />
              <circle r={isActive ? 6 : 4.5} fill={isActive ? "#FFC928" : "var(--map-node)"} stroke={isActive ? "#14243B" : "var(--map-sea)"} strokeWidth={1.75} style={{ transition: "r 150ms ease-out" }} />
              {(showLabels || isActive) && (
                <text x={label.x} y={label.y} textAnchor={label.anchor} fontSize={12} fontWeight={isActive ? 700 : 600} fill="var(--map-label)" stroke="var(--map-sea)" strokeWidth={3.5} strokeLinejoin="round" paintOrder="stroke" pointerEvents="none">
                  {markerLabel(d)}
                </text>
              )}
            </g>
          </Marker>
        );
      })}
    </g>
  );
}
