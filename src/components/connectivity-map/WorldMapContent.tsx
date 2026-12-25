"use client";
import { animate, useInView, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ComposableMap, Geographies, Geography, Graticule, ZoomableGroup } from "react-simple-maps";
import type { Feature, Geometry } from "geojson";
import topology from "world-atlas/countries-110m.json";
import { formatUsd } from "@/lib/utils";
import { ConnectionRoutes } from "./ConnectionRoutes";
import { DestinationMarkers } from "./DestinationMarkers";
import { DestinationPanel } from "./DestinationPanel";
import { MapControls } from "./MapControls";
import { RegionFilters } from "./RegionFilters";
import { buildRoutes, MAP_WIDTH, MAX_ZOOM, MIN_ZOOM, PHONE_VIEW, REGION_VIEW } from "./map-data";
import type { MapDestination, MapView, RegionFilter } from "./map-types";

const withoutAntarctica = (features: Feature<Geometry>[]) => features.filter((f) => f.id !== "010");
const PROJECTION = { rotate: [-11, 0, 0] as [number, number, number], scale: 187 };

interface Tooltip { name: string; price: number | null; x: number; y: number }

export default function WorldMapContent({ destinations, initialCode }: { destinations: MapDestination[]; initialCode?: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const phone = width > 0 && width < 560;
  const height = phone ? 900 : 520;

  const [region, setRegion] = useState<RegionFilter>("All");
  const [selected, setSelected] = useState(() => destinations.find((d) => d.code === initialCode)?.code ?? destinations[0].code);
  const [hovered, setHovered] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<Tooltip | null>(null);
  const [view, setView] = useState<MapView>(REGION_VIEW.All);
  const viewRef = useRef(view);
  const motion = useRef<{ stop: () => void } | null>(null);
  const reduced = useReducedMotion() ?? false;
  const inView = useInView(frame, { margin: "100px" });

  const apply = useCallback((next: MapView) => { viewRef.current = next; setView(next); }, []);
  const flyTo = useCallback((target: MapView) => {
    motion.current?.stop();
    const start = viewRef.current;
    if (reduced) return apply(target);
    motion.current = animate(0, 1, {
      duration: 0.55, ease: [0.2, 0, 0, 1],
      onUpdate: (t) => apply({
        center: [start.center[0] + (target.center[0] - start.center[0]) * t, start.center[1] + (target.center[1] - start.center[1]) * t],
        zoom: start.zoom + (target.zoom - start.zoom) * t,
      }),
    });
  }, [apply, reduced]);
  const home = useCallback((r: RegionFilter) => (r === "All" && phone ? PHONE_VIEW : REGION_VIEW[r]), [phone]);

  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => { observer.disconnect(); motion.current?.stop(); };
  }, []);
  const [wasPhone, setWasPhone] = useState(false);
  if (phone !== wasPhone) { setWasPhone(phone); setView(phone ? PHONE_VIEW : REGION_VIEW.All); }
  useEffect(() => { viewRef.current = view; }, [view]);

  const visible = useMemo(() => destinations.filter((d) => region === "All" || d.region === region), [destinations, region]);
  const routes = useMemo(() => {
    const codes = new Set(visible.map((d) => d.code));
    return buildRoutes(destinations).filter((r) => codes.has(r.from.code) || codes.has(r.to.code));
  }, [destinations, visible]);
  const byNumeric = useMemo(() => new Map(visible.filter((d) => d.isoNumeric).map((d) => [d.isoNumeric, d])), [visible]);
  const active = destinations.find((d) => d.code === selected) ?? destinations[0];

  const changeRegion = (next: RegionFilter) => {
    setRegion(next);
    setTooltip(null);
    const first = destinations.find((d) => next === "All" || d.region === next);
    if (first && next !== "All" && active.region !== next) setSelected(first.code);
    flyTo(home(next));
  };
  const zoomBy = (factor: number) => flyTo({ ...viewRef.current, zoom: Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, viewRef.current.zoom * factor)) });
  const reset = () => { setRegion("All"); setTooltip(null); flyTo(home("All")); };

  const hover = (destination: MapDestination | null, element?: Element) => {
    setHovered(destination?.code ?? null);
    const box = frame.current?.getBoundingClientRect();
    if (!destination || !element || !box) return setTooltip(null);
    const at = element.getBoundingClientRect();
    setTooltip({ name: destination.name, price: destination.startingPrice, x: at.left + at.width / 2 - box.left, y: at.top - box.top });
  };

  // SVG units per screen pixel, so markers and labels keep their size at any zoom or container width.
  const unit = (width ? MAP_WIDTH / width : 1) / view.zoom;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <RegionFilters value={region} onChange={changeRegion} destinations={destinations} />
        </div>
        <div ref={frame} data-testid="world-map" data-zoom={view.zoom.toFixed(2)} className="relative overflow-hidden rounded-xl border bg-[var(--map-sea)]">
          <div className="relative">
          <ComposableMap
            width={MAP_WIDTH} height={height} projection="geoNaturalEarth1" projectionConfig={PROJECTION}
            role="group" aria-label="World map of JavaMifi demo destinations" className="block h-auto w-full select-none" style={{ aspectRatio: `${MAP_WIDTH} / ${height}` }}
          >
            <ZoomableGroup
              center={view.center} zoom={view.zoom} minZoom={MIN_ZOOM} maxZoom={MAX_ZOOM}
              translateExtent={[[-60, -60], [MAP_WIDTH + 60, height + 60]]}
              // The wheel keeps scrolling the page unless Ctrl or Cmd is held. One-finger drags pan only once zoomed in.
              filterZoomEvent={(event) => {
                if (event.type === "wheel") return (event as WheelEvent).ctrlKey || (event as WheelEvent).metaKey;
                if (event.type.startsWith("touch")) return (event as TouchEvent).touches.length > 1 || viewRef.current.zoom > 1.05;
                return !(event as MouseEvent).button;
              }}
              onMoveStart={() => { motion.current?.stop(); setTooltip(null); }}
              onMoveEnd={({ coordinates, zoom }) => { if (coordinates && zoom) apply({ center: coordinates, zoom }); }}
              className="cursor-grab active:cursor-grabbing"
            >
              <rect x={-MAP_WIDTH} y={-height} width={MAP_WIDTH * 3} height={height * 3} fill="transparent" />
              <Graticule stroke="var(--map-grid)" strokeWidth={0.6} step={[20, 20]} style={{ vectorEffect: "non-scaling-stroke" }} />
              <Geographies geography={topology as never} parseGeographies={withoutAntarctica}>
                {({ geographies }) => geographies.map((geo) => {
                  const destination = byNumeric.get(String(geo.id));
                  const isActive = destination?.code === active.code;
                  return (
                    <Geography
                      key={geo.rsmKey} geography={geo} tabIndex={-1} aria-hidden
                      fill={isActive ? "#FFC928" : destination ? "var(--map-land-live)" : "var(--map-land)"}
                      stroke="var(--map-border)" strokeWidth={0.6}
                      style={{ vectorEffect: "non-scaling-stroke", transition: "fill 200ms ease-out", cursor: destination ? "pointer" : undefined, outline: "none" }}
                      onClick={destination ? () => setSelected(destination.code) : undefined}
                      onMouseEnter={destination ? () => setHovered(destination.code) : undefined}
                      onMouseLeave={destination ? () => setHovered(null) : undefined}
                    />
                  );
                })}
              </Geographies>
              <ConnectionRoutes routes={routes} highlight={hovered ?? active.code} unit={unit} animated={inView && !reduced} />
              <DestinationMarkers destinations={visible} selected={active.code} hovered={hovered} unit={unit} showLabels={!phone || view.zoom > 2.2} animated={inView && !reduced} onHover={hover} onSelect={(d) => setSelected(d.code)} />
            </ZoomableGroup>
          </ComposableMap>

          <MapControls onZoomIn={() => zoomBy(1.6)} onZoomOut={() => zoomBy(1 / 1.6)} onReset={reset} canZoomIn={view.zoom < MAX_ZOOM - 0.01} canZoomOut={view.zoom > MIN_ZOOM + 0.01} />
          </div>
          {tooltip && (
            <div role="tooltip" className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full animate-fade whitespace-nowrap rounded-md bg-navy px-3 py-1.5 text-[13px] text-white shadow-lift" style={{ left: tooltip.x, top: tooltip.y - 6 }}>
              <span className="font-semibold">{tooltip.name}</span>
              {tooltip.price !== null && <span className="num ml-2 text-yellow">from {formatUsd(tooltip.price)}</span>}
            </div>
          )}
          <ul className="flex flex-wrap gap-x-5 gap-y-1 border-t bg-surface px-4 py-2.5 text-[13px] text-fg-2">
            <li className="flex items-center gap-2"><span aria-hidden className="size-2.5 rounded-full bg-[var(--map-node)]" />Has plans</li>
            <li className="flex items-center gap-2"><span aria-hidden className="size-2.5 rounded-full bg-yellow" />Selected</li>
            <li className="flex items-center gap-2"><svg aria-hidden width="22" height="6"><path d="M0 3h22" stroke="var(--map-route)" strokeWidth="1.5" strokeDasharray="4 4" /></svg>Illustrative route, not live traffic</li>
          </ul>
        </div>
      </div>
      <DestinationPanel
        destination={active} nearby={visible}
        onSelect={(code) => {
          setSelected(code);
          const d = destinations.find((x) => x.code === code);
          if (d) flyTo({ center: [d.longitude, d.latitude], zoom: Math.max(viewRef.current.zoom, 2) });
        }}
      />
    </div>
  );
}
