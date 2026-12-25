"use client";
import { memo, useEffect, useRef } from "react";
import { arc, arcPoint } from "./map-data";
import type { MapRoute } from "./map-types";

interface Props { routes: MapRoute[]; highlight: string; animated: boolean }

/**
 * A dot travelling along a route. The curve is sampled into transform keyframes, which the browser
 * runs on the compositor. SVG animateMotion or a looping dash would repaint on every frame instead.
 */
function Signal({ route, offset }: { route: MapRoute; offset: number }) {
  const dot = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const steps = 28;
    const frames = Array.from({ length: steps + 1 }, (_, i) => {
      const p = arcPoint(route.from, route.to, i / steps);
      return { transform: `translate(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px)`, opacity: i === 0 || i === steps ? 0 : 1 };
    });
    const duration = 2600 + Math.hypot(route.to.x - route.from.x, route.to.y - route.from.y) * 3;
    const run = dot.current?.animate(frames, { duration, delay: -duration * offset, iterations: Infinity });
    return () => run?.cancel();
  }, [route, offset]);
  return <span ref={dot} className="absolute left-0 top-0"><span className="absolute -left-1 -top-1 size-2 rounded-full bg-[var(--map-route-lit)]" style={{ transform: "scale(calc(1 / var(--k)))" }} /></span>;
}

export const ConnectionRoutes = memo(function ConnectionRoutes({ routes, highlight, animated }: Props) {
  const lit = routes.filter((r) => r.from.code === highlight || r.to.code === highlight);
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <svg className="absolute inset-0 size-full will-change-transform">
        <g data-testid="map-routes" className="map-space" fill="none" strokeLinecap="round">
          {routes.filter((r) => !lit.includes(r)).map((r) => <path key={r.id} d={arc(r.from, r.to)} vectorEffect="non-scaling-stroke" stroke="var(--map-route)" strokeWidth={1.25} strokeDasharray="2 5" opacity={0.6} />)}
          {/* A highlighted route draws itself once, then stays still. */}
          {lit.map((r) => <path key={r.id} d={arc(r.from, r.to)} pathLength={1} strokeDasharray={1} stroke="var(--map-route-lit)" style={{ strokeWidth: "calc(2px / var(--k))" }} className={animated ? "animate-draw" : undefined} />)}
        </g>
      </svg>
      {animated && <div className="map-space absolute left-0 top-0 origin-top-left">{lit.flatMap((r) => [0, 0.5].map((offset) => <Signal key={`${r.id}${offset}`} route={r} offset={offset} />))}</div>}
    </div>
  );
});
