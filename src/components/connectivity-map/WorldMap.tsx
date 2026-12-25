"use client";
import dynamic from "next/dynamic";
import type { MapDestination } from "./map-types";

const Content = dynamic(() => import("./WorldMapContent"), {
  ssr: false, // geography data is loaded only when the map is on the page
  loading: () => <div role="status" className="grid min-h-[480px] place-items-center rounded-xl border bg-[var(--map-sea)] text-sm text-fg-2">Loading the world map…</div>,
});

export function WorldMap({ destinations, initialCode }: { destinations: MapDestination[]; initialCode?: string }) {
  if (!destinations.length) return <p className="rounded-xl border bg-surface p-8 text-center text-fg-2">No destinations are published yet.</p>;
  return <Content destinations={destinations} initialCode={initialCode} />;
}
