import type { Destination, Region } from "@/types";

export interface MapPlan { slug: string; name: string; category: string; price: number }

export type MapDestination = Pick<
  Destination,
  "code" | "isoNumeric" | "name" | "region" | "capital" | "networkProvider" | "networkType" | "productCount" | "startingPrice" | "isDemo"
> & {
  /** Position on the 1000 by 460 map, projected on the server. */
  x: number;
  y: number;
  plans: MapPlan[];
};

export type RegionFilter = Region | "All";
/** Map point shown in the middle of the frame, and the zoom around it. */
export interface MapView { x: number; y: number; zoom: number }
export interface MapRoute { id: string; from: MapDestination; to: MapDestination }
