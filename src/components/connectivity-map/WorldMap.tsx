"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { MapDestination } from "./map-types";

const placeholder = "aspect-[10/9] w-full rounded-xl bg-[var(--map-sea)] min-[560px]:aspect-[1000/460]";
const Content = dynamic(() => import("./WorldMapContent"), { ssr: false, loading: () => <div className={placeholder} /> });

/** Downloads and mounts the map only when the visitor gets close to it. */
export function WorldMap({ destinations, initialCode }: { destinations: MapDestination[]; initialCode?: string }) {
  const mount = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!mount.current) return;
    const observer = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) { setNear(true); observer.disconnect(); } }, { rootMargin: "500px" });
    observer.observe(mount.current);
    return () => observer.disconnect();
  }, []);
  if (!destinations.length) return <p className="border-y py-8 text-fg-2">No destinations are published yet.</p>;
  return <div ref={mount} data-testid="map-mount">{near ? <Content destinations={destinations} initialCode={initialCode} /> : <div className={placeholder} />}</div>;
}
