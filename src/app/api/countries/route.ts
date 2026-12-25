import { getAllCountries } from "@/lib/external-api/countries";
import { ok, route } from "@/lib/utils/api";
import { getDestinations } from "@/services/catalog";

/** Every country from the external API, flagged by whether OUR catalogue sells plans there. */
export const GET = route("GET /countries", async () => {
  const [countries, destinations] = await Promise.all([getAllCountries(), getDestinations()]);
  const sold = new Set(destinations.filter((d) => d.productCount > 0).map((d) => d.code));
  return ok({
    source: countries.source,
    countries: countries.data.map((c) => ({ ...c, inCatalogue: sold.has(c.code) })),
  });
});
