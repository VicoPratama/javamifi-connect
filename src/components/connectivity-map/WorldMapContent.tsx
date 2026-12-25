"use client";
import { memo, useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { ConnectionRoutes } from "./ConnectionRoutes";
import { DestinationMarkers } from "./DestinationMarkers";
import { DestinationChips, DestinationPanel } from "./DestinationPanel";
import { MapControls } from "./MapControls";
import { RegionFilters } from "./RegionFilters";
import land from "./land.json";
import { buildRoutes, MAX_ZOOM, MIN_ZOOM, PHONE_VIEW, REGION_VIEW } from "./map-data";
import type { MapDestination, RegionFilter } from "./map-types";
import { useMapView } from "./use-map-view";

const COUNTRIES = Object.entries(land as Record<string, string>);
const QUERY = "(prefers-reduced-motion: reduce)";
const watchMotion = (notify: () => void) => { const q = matchMedia(QUERY); q.addEventListener("change", notify); return () => q.removeEventListener("change", notify); };

/** Countries sit on a layer that is painted once and stays put while routes animate above it. */
const Land = memo(function Land({ live, selected }: { live: Map<string, string>; selected: string }) {
  return (
    <svg role="img" aria-label="World map of the destinations on sale" className="absolute inset-0 size-full will-change-transform">
      <g className="map-space" stroke="var(--map-border)" strokeWidth={0.75}>
        {COUNTRIES.map(([iso, d]) => {
          const code = live.get(iso);
          return <path key={iso} d={d} data-land={code} vectorEffect="non-scaling-stroke" fill={!code ? "var(--map-land)" : code === selected ? "#ffe600" : "var(--map-land-live)"} className={code && "cursor-pointer"} />;
        })}
      </g>
    </svg>
  );
});

export default function WorldMapContent({ destinations, initialCode }: { destinations: MapDestination[]; initialCode?: string }) {
  const [region, setRegion] = useState<RegionFilter>("All");
  const [selected, setSelected] = useState(() => destinations.find((d) => d.code === initialCode)?.code ?? destinations[0].code);
  const [hovered, setHovered] = useState<string | null>(null);
  const [inView, setInView] = useState(false);
  const reduced = useSyncExternalStore(watchMotion, () => matchMedia(QUERY).matches, () => false);
  const { frame, zoom, phone, flyTo, zoomBy, view, handlers } = useMapView((isPhone) => (isPhone ? PHONE_VIEW : REGION_VIEW.All), reduced);
  const home = phone ? PHONE_VIEW : REGION_VIEW.All;
  const animated = inView && !reduced;

  // Nothing moves while the map is off screen.
  useEffect(() => {
    if (!frame.current) return;
    const observer = new IntersectionObserver((entries) => setInView(entries[entries.length - 1].isIntersecting));
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, [frame]);

  const visible = useMemo(() => destinations.filter((d) => region === "All" || d.region === region), [destinations, region]);
  const routes = useMemo(() => {
    const codes = new Set(visible.map((d) => d.code));
    return buildRoutes(destinations).filter((r) => codes.has(r.from.code) || codes.has(r.to.code));
  }, [destinations, visible]);
  const live = useMemo(() => new Map(visible.flatMap((d) => (d.isoNumeric ? [[d.isoNumeric, d.code] as const] : []))), [visible]);
  const active = destinations.find((d) => d.code === selected) ?? destinations[0];

  const changeRegion = (next: RegionFilter) => {
    setRegion(next);
    const first = destinations.find((d) => d.region === next);
    if (first && active.region !== next) setSelected(first.code);
    flyTo(next === "All" ? home : REGION_VIEW[next]);
  };
  const jump = useCallback((code: string) => {
    const d = destinations.find((x) => x.code === code);
    if (!d) return;
    setSelected(code);
    flyTo({ x: d.x, y: d.y, zoom: Math.max(view.current.zoom, 2.4) });
  }, [destinations, flyTo, view]);
  const landCode = (target: EventTarget) => (target as Element).getAttribute?.("data-land") ?? null;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0">
        <div className="mb-4"><RegionFilters value={region} onChange={changeRegion} destinations={destinations} /></div>
        <div className="overflow-hidden rounded-xl border">
          <div
            ref={frame} data-testid="world-map" data-zoom={zoom.toFixed(2)} role="group" aria-label="Interactive map"
            className="relative aspect-[10/9] w-full cursor-grab select-none overflow-hidden bg-[var(--map-sea)] active:cursor-grabbing min-[560px]:aspect-[1000/460]"
            // At the opening zoom a vertical swipe still scrolls the page. Closer in, one finger pans freely.
            style={{ touchAction: zoom > home.zoom + 0.05 ? "none" : "pan-y" }}
            {...handlers}
            onClick={(e) => { const code = landCode(e.target); if (code) setSelected(code); }}
            onMouseOver={(e) => { const code = landCode(e.target); if (code || (e.target as Element).tagName === "path") setHovered(code); }}
            onMouseLeave={() => setHovered(null)}
          >
            <Land live={live} selected={active.code} />
            <ConnectionRoutes routes={routes} highlight={hovered ?? active.code} animated={animated} />
            <DestinationMarkers destinations={visible} selected={active.code} hovered={hovered} showLabels={!phone || zoom > 2.2} animated={animated} onHover={setHovered} onSelect={setSelected} />
            <MapControls onZoomIn={() => zoomBy(1.6)} onZoomOut={() => zoomBy(1 / 1.6)} onReset={() => { setRegion("All"); flyTo(home); }} canZoomIn={zoom < MAX_ZOOM - 0.01} canZoomOut={zoom > MIN_ZOOM + 0.01} />
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-1 border-t bg-surface px-4 py-2.5 text-[13px] text-fg-2">
            <li className="flex items-center gap-2"><span aria-hidden className="size-2.5 rounded-full bg-[var(--map-node)]" />Has plans</li>
            <li className="flex items-center gap-2"><span aria-hidden className="size-2.5 rounded-full bg-yellow" />Selected</li>
            <li className="flex items-center gap-2"><svg aria-hidden width="22" height="6"><path d="M0 3h22" stroke="var(--map-route)" strokeWidth="1.5" strokeDasharray="4 4" /></svg>Illustrative route, not live traffic</li>
          </ul>
        </div>
        <DestinationChips destinations={visible} selected={active.code} onSelect={jump} />
      </div>
      <DestinationPanel destination={active} />
    </div>
  );
}
