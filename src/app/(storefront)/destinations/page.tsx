import type { Metadata } from "next";
import { toMapDestinations } from "@/components/connectivity-map/map-data";
import { DestinationExplorer } from "@/components/destinations/destination-explorer";
import { PageHero } from "@/components/layout/page-hero";
import { plural } from "@/lib/utils";
import { getDestinations, getProducts } from "@/services/catalog";

export const metadata: Metadata = { title: "Destinations", description: "Find eSIM, Pocket WiFi and Travel SIM plans by country, as a list or on a map." };

export default async function DestinationsPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const [{ view }, all, products] = await Promise.all([searchParams, getDestinations(), getProducts()]);
  const destinations = all.filter((d) => d.productCount > 0);
  return (
    <>
      <PageHero title="Where are you going next?" text={`${plural(destinations.length, "destination")} with plans you can order today. Browse the list or explore the map.`} image="/images/australia.webp" />
      <DestinationExplorer destinations={destinations} map={toMapDestinations(destinations, products)} initialView={view === "map" ? "map" : "list"} />
    </>
  );
}
