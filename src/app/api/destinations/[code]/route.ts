import { getCountry } from "@/lib/external-api/countries";
import { ApiError, ok, route } from "@/lib/utils/api";
import { getDestination, getProducts } from "@/services/catalog";

export const GET = route("GET /destinations/[code]", async (_request, { params }: { params: Promise<{ code: string }> }) => {
  const { code } = await params;
  const destination = await getDestination(code);
  if (!destination) throw new ApiError(404, "NOT_FOUND", "We do not have plans for this destination yet.");
  const [country, products] = await Promise.all([getCountry(code), getProducts()]);
  return ok({ destination, country: country.data, countrySource: country.source, products: products.filter((p) => p.destinations.some((d) => d.code === destination.code)) });
});
