import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { appUrl } from "@/config/env";
import { getDestinations, getProducts } from "@/services/catalog";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const [destinations, products] = await Promise.all([getDestinations(), getProducts()]);
  return ["", "/destinations", "/products", "/travel-assistant", "/help", ...destinations.filter((d) => d.productCount).map((d) => `/destinations/${d.code.toLowerCase()}`), ...products.map((p) => `/products/${p.slug}`)].map((path) => ({ url: `${appUrl()}${path}` }));
}
