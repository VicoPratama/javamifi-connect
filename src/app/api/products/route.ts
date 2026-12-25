import { ok, route } from "@/lib/utils/api";
import { filterProducts, parseFilters } from "@/lib/utils/filters";
import { getProducts } from "@/services/catalog";

export const GET = route("GET /products", async (request) =>
  ok(filterProducts(await getProducts(), parseFilters(new URL(request.url).searchParams))));
