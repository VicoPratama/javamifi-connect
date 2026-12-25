import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHero } from "@/components/layout/page-hero";
import { Catalogue } from "@/components/products/catalogue";
import { getCategories, getDestinations, getProducts } from "@/services/catalog";

export const metadata: Metadata = { title: "Plans", description: "Compare travel eSIM, Pocket WiFi and Travel SIM plans by data, validity and price." };

export default async function ProductsPage() {
  const [products, destinations, categories] = await Promise.all([getProducts(), getDestinations(), getCategories()]);
  return (
    <>
      <PageHero title="All plans" text="eSIM, Pocket WiFi and Travel SIM in one list. Filter by country, data, days or price." />
      <Suspense><Catalogue products={products} categories={categories} destinations={destinations.filter((d) => d.productCount > 0).map(({ code, name }) => ({ code, name }))} /></Suspense>
    </>
  );
}
