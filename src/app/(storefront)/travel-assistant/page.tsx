import type { Metadata } from "next";
import { PageHero } from "@/components/layout/page-hero";
import { Assistant } from "@/components/travel-assistant/assistant";
import { modes } from "@/config/env";
import { getDestinations } from "@/services/catalog";

export const metadata: Metadata = { title: "Travel Assistant", description: "Describe your trip and get data plan suggestions from the JavaMifi catalogue." };
export default async function AssistantPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { q } = await searchParams;
  const destinations = (await getDestinations()).filter((d) => d.productCount > 0).map(({ code, name }) => ({ code, name }));
  return (<><PageHero title="Your Personal Connectivity Concierge." text="Describe your trip. Get plans that fit, with the reason for each one." image="/images/concierge.webp" imagePosition="object-[50%_40%]" className="lg:py-12" /><Assistant destinations={destinations} engine={modes.ai} question={typeof q === "string" ? q.slice(0, 300) : undefined} /></>);
}
