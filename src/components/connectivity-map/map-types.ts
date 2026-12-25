import type { Destination, Region } from "@/types";

export interface MapPlan { slug: string; name: string; category: string; price: number }

export type MapDestination = Pick<
  Destination,
  "code" | "isoNumeric" | "name" | "region" | "capital" | "latitude" | "longitude" | "networkProvider" | "networkType" | "productCount" | "startingPrice" | "isDemo"
> & { plans: MapPlan[] };

export type RegionFilter = Region | "All";
export interface MapView { center: [number, number]; zoom: number }
export interface MapRoute { id: string; from: MapDestination; to: MapDestination }
