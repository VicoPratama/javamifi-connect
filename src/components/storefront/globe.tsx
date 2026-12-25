"use client";
import { Pause, Play } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { Media } from "@/components/ui/media";
import { cn, formatIdr } from "@/lib/utils";
import type { Destination } from "@/types";
import { createGlobe, type GlobeEngine } from "./globe-engine";

/** A globe you can turn. Every place on it can be chosen, and choosing one flies there from Jakarta. */
export default function Globe({ destinations, selected, onSelect }: { destinations: Destination[]; selected: string; onSelect: (code: string) => void }) {
  const box = useRef<HTMLDivElement>(null), base = useRef<HTMLCanvasElement>(null), top = useRef<HTMLCanvasElement>(null);
  const items = useRef(new Map<string, HTMLElement>());
  const engine = useRef<GlobeEngine>(null);
  const pointer = useRef<{ x: number; y: number; moved: number } | null>(null);
  const [playing, setPlaying] = useState(true);
  const place = destinations.find((d) => d.code === selected);
  const first = useRef(selected);

  useEffect(() => {
    if (!box.current || !base.current || !top.current) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const globe = createGlobe(base.current, top.current, destinations.map((d) => ({ code: d.code, iso: d.isoNumeric, lon: d.longitude, lat: d.latitude })), (id, x, y, visible) => {
      const el = items.current.get(id);
      if (!el) return;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      el.style.visibility = visible ? "visible" : "hidden";
    }, reduced);
    engine.current = globe;
    globe.resize(box.current.clientWidth);
    globe.show(true);
    globe.fly(first.current, true);
    const resized = new ResizeObserver(([entry]) => globe.resize(entry.contentRect.width));
    resized.observe(box.current);
    const seen = new IntersectionObserver((entries) => globe.show(entries[entries.length - 1].isIntersecting));
    seen.observe(box.current);
    return () => { resized.disconnect(); seen.disconnect(); globe.destroy(); engine.current = null; };
  }, [destinations]);

  useEffect(() => {
    if (first.current === selected) return;
    first.current = selected;
    engine.current?.fly(selected);
  }, [selected]);

  const keep = useCallback((el: HTMLElement | null) => {
    const id = el?.dataset.place;
    if (!el || !id) return;
    items.current.set(id, el);
    return () => { items.current.delete(id); };
  }, []);
  const drag = {
    onPointerDown: (e: PointerEvent) => { pointer.current = { x: e.clientX, y: e.clientY, moved: 0 }; engine.current?.hold(); },
    onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
      const p = pointer.current;
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY; p.moved += Math.abs(dx) + Math.abs(dy);
      if (p.moved < 5) return;
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId);
      engine.current?.drag(dx, dy);
    },
    onPointerUp: () => { pointer.current = null; engine.current?.release(); },
    onPointerLeave: () => { if (pointer.current) { pointer.current = null; engine.current?.release(); } },
    onPointerCancel: () => { pointer.current = null; engine.current?.release(); },
  };

  return (
    <div ref={box} data-testid="globe" className="absolute inset-0 animate-fade cursor-grab touch-pan-y select-none active:cursor-grabbing" {...drag}>
      <canvas ref={base} aria-hidden className="absolute inset-0 size-full" />
      {/* The same choices are in the planner's Destination list, so these stay out of the tab order. */}
      <div aria-hidden>
        {destinations.map((d) => (
          <button key={d.code} ref={keep} data-place={d.code} type="button" tabIndex={-1} onClick={() => onSelect(d.code)} className="group invisible absolute left-0 top-0 will-change-transform">
            <span className="absolute -left-3.5 -top-3.5 grid size-7 place-items-center"><span className={cn("size-3 rounded-full border-2 border-white bg-navy transition-transform group-hover:scale-150", d.code === selected && "opacity-0")} /></span>
            <span className="pointer-events-none absolute bottom-4 left-0 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-navy px-3 py-1 text-[13px] font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">{d.name}</span>
          </button>
        ))}
      </div>
      <canvas ref={top} aria-hidden className="pointer-events-none absolute inset-0 size-full" />
      {place && (
        <div ref={keep} data-place="photo" className="invisible absolute left-0 top-0 will-change-transform">
          <Link key={place.code} href={`/destinations/${place.code.toLowerCase()}`} draggable={false} className="group absolute flex w-44 -translate-x-1/2 -translate-y-[3.25rem] animate-pop flex-col items-center lg:-translate-y-[4.5rem]">
            <span className="relative size-26 overflow-hidden rounded-full border-4 border-white bg-brand shadow-lift lg:size-36"><Media src={place.imageUrl} alt={`${place.name}, ${place.region}`} fill sizes="260px" draggable={false} className="object-cover transition-transform duration-300 group-hover:scale-110" /></span>
            <span className="relative -mt-4 whitespace-nowrap rounded-full bg-navy px-3.5 py-1.5 text-center text-[13px] font-semibold leading-tight text-white">{place.name}{place.startingPrice !== null && <span className="num text-yellow"> {formatIdr(place.startingPrice)}</span>}</span>
          </Link>
        </div>
      )}
      <button type="button" data-paused={playing ? undefined : ""} aria-label={playing ? "Pause animation" : "Play animation"} onPointerDown={(e) => e.stopPropagation()} onClick={() => { engine.current?.play(!playing); setPlaying(!playing); }}
        className="absolute bottom-1 left-1 grid size-10 place-items-center rounded-full bg-navy text-white transition-colors hover:bg-deep focus-visible:outline-navy lg:bottom-4 lg:left-6">{playing ? <Pause className="size-4" /> : <Play className="size-4" />}</button>
    </div>
  );
}
