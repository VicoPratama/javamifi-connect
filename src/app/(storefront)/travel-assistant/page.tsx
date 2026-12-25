import type { Metadata } from "next";
import { PageHero } from "@/components/layout/page-hero";
import { Assistant } from "@/components/travel-assistant/assistant";
import { modes } from "@/config/env";
import { getDestinations } from "@/services/catalog";

export const metadata: Metadata = { title: "Travel Assistant", description: "Describe your trip and get data plan suggestions from the JavaMifi catalogue." };
export default async function AssistantPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const destinations = (await getDestinations()).filter((d) => d.productCount > 0).map(({ code, name }) => ({ code, name }));
  return (<><PageHero title="Travel assistant" text="Describe your trip and get plans from our catalogue, with the reason for each one." /><Assistant destinations={destinations} engine={modes.ai} initialMessage={typeof q === "string" ? q.slice(0, 600) : ""} /></>);
}
