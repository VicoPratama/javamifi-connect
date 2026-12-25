import type { Metadata } from "next";
import { PageHero } from "@/components/layout/page-hero";
import { TrackOrder } from "@/components/tracking/track-order";

export const metadata: Metadata = { title: "Track order", description: "Check payment, delivery and activation steps for your JavaMifi order." };
export default async function TrackPage({ searchParams }: { searchParams: Promise<{ reference?: string }> }) {
  const { reference } = await searchParams;
  return (<><PageHero title="Track your order" text="See payment status, delivery progress and activation steps in one place." className="pb-20 lg:pb-24" /><TrackOrder initialReference={typeof reference === "string" ? reference.slice(0, 30) : ""} /></>);
}
