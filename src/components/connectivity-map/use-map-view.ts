"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { MAP_HEIGHT, MAP_WIDTH, MAX_ZOOM, MIN_ZOOM } from "./map-data";
import type { MapView } from "./map-types";

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/**
 * Pan and zoom without rendering React on every frame: the position lives in three CSS variables
 * on the frame (--k scale, --x and --y offset), and only the settled zoom level becomes state.
 */
export function useMapView(home: (phone: boolean) => MapView, reduced: boolean) {
  const frame = useRef<HTMLDivElement>(null);
  const view = useRef<MapView>(home(false));
  const size = useRef({ width: 0, height: 0 });
  const raf = useRef(0);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const dragged = useRef(false);
  const [zoom, setZoom] = useState(1);
  const [phone, setPhone] = useState(false);

  const place = useCallback((next: MapView) => {
    const { width, height } = size.current;
    if (!width || !frame.current) return;
    const z = clamp(next.zoom, MIN_ZOOM, MAX_ZOOM);
    const k = (width / MAP_WIDTH) * z;
    const axis = (center: number, frameSize: number, mapSize: number) =>
      mapSize * k <= frameSize ? (frameSize - mapSize * k) / 2 : clamp(frameSize / 2 - center * k, frameSize - mapSize * k, 0);
    const x = axis(next.x, width, MAP_WIDTH), y = axis(next.y, height, MAP_HEIGHT);
    view.current = { zoom: z, x: (width / 2 - x) / k, y: (height / 2 - y) / k };
    const { style } = frame.current;
    style.setProperty("--k", String(k));
    style.setProperty("--x", `${x}px`);
    style.setProperty("--y", `${y}px`);
  }, []);

  const flyTo = useCallback((target: MapView) => {
    cancelAnimationFrame(raf.current);
    const from = view.current, start = performance.now();
    const step = (now: number) => {
      const t = reduced ? 1 : Math.min(1, Math.max(0, (now - start) / 420));
      const e = 1 - (1 - t) ** 3;
      place({ x: from.x + (target.x - from.x) * e, y: from.y + (target.y - from.y) * e, zoom: from.zoom + (target.zoom - from.zoom) * e });
      if (t < 1) raf.current = requestAnimationFrame(step);
      else setZoom(view.current.zoom);
    };
    raf.current = requestAnimationFrame(step);
  }, [place, reduced]);

  useLayoutEffect(() => {
    const element = frame.current;
    if (!element) return;
    let wasPhone: boolean | null = null;
    const measure = () => {
      size.current = { width: element.clientWidth, height: element.clientHeight };
      const isPhone = element.clientWidth < 560;
      place(isPhone === wasPhone ? view.current : home(isPhone));
      if (isPhone !== wasPhone) { wasPhone = isPhone; setPhone(isPhone); setZoom(view.current.zoom); }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => { observer.disconnect(); cancelAnimationFrame(raf.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- measured once, then on resize
  }, []);

  /** Zooms while keeping the map point under (px, py) in place. */
  const zoomAt = useCallback((factor: number, px: number, py: number) => {
    const { width, height } = size.current;
    const k = (width / MAP_WIDTH) * view.current.zoom;
    const next = clamp(view.current.zoom * factor, MIN_ZOOM, MAX_ZOOM);
    const nk = (width / MAP_WIDTH) * next;
    const mx = view.current.x + (px - width / 2) / k, my = view.current.y + (py - height / 2) / k;
    place({ zoom: next, x: mx - (px - width / 2) / nk, y: my - (py - height / 2) / nk });
  }, [place]);

  // The wheel keeps scrolling the page unless Ctrl or Cmd is held.
  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    let settle = 0;
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const box = element.getBoundingClientRect();
      zoomAt(Math.exp(-clamp(e.deltaY, -60, 60) * 0.008), e.clientX - box.left, e.clientY - box.top);
      clearTimeout(settle);
      settle = window.setTimeout(() => setZoom(view.current.zoom), 120);
    };
    element.addEventListener("wheel", wheel, { passive: false });
    return () => { element.removeEventListener("wheel", wheel); clearTimeout(settle); };
  }, [zoomAt]);

  const handlers = {
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
      if (e.button) return;
      cancelAnimationFrame(raf.current);
      if (!pointers.current.size) dragged.current = false;
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    },
    onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
      const last = pointers.current.get(e.pointerId);
      if (!last) return;
      const dx = e.clientX - last.x, dy = e.clientY - last.y;
      if (!dragged.current && Math.hypot(dx, dy) < 5) return;
      if (!dragged.current) { dragged.current = true; e.currentTarget.setPointerCapture(e.pointerId); }
      const other = [...pointers.current].find(([id]) => id !== e.pointerId)?.[1];
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (other) {
        const box = e.currentTarget.getBoundingClientRect();
        const before = Math.hypot(last.x - other.x, last.y - other.y) || 1;
        zoomAt(Math.hypot(e.clientX - other.x, e.clientY - other.y) / before, (e.clientX + other.x) / 2 - box.left, (e.clientY + other.y) / 2 - box.top);
      } else {
        const k = (size.current.width / MAP_WIDTH) * view.current.zoom;
        place({ ...view.current, x: view.current.x - dx / k, y: view.current.y - dy / k });
      }
    },
    onPointerUp: (e: PointerEvent<HTMLDivElement>) => { pointers.current.delete(e.pointerId); setZoom(view.current.zoom); },
    onPointerCancel: (e: PointerEvent<HTMLDivElement>) => { pointers.current.delete(e.pointerId); setZoom(view.current.zoom); },
    // A drag that ends on a country or marker is not a click on it.
    onClickCapture: (e: MouseEvent) => { if (dragged.current) { e.stopPropagation(); e.preventDefault(); dragged.current = false; } },
  };

  const zoomBy = (factor: number) => flyTo({ ...view.current, zoom: clamp(view.current.zoom * factor, MIN_ZOOM, MAX_ZOOM) });
  return { frame, zoom, phone, flyTo, zoomBy, view, handlers };
}
