import { ok, route } from "@/lib/utils/api";
import { getDestinations } from "@/services/catalog";
import { REGIONS } from "@/types";

export const GET = route("GET /destinations", async (request) => {
  const params = new URL(request.url).searchParams;
  const region = params.get("region");
  const search = params.get("search")?.toLowerCase().trim();
  const destinations = (await getDestinations()).filter(
    (d) =>
      (!region || !REGIONS.includes(region as never) || d.region === region) &&
      (!search || `${d.name} ${d.code} ${d.capital ?? ""} ${d.cities.join(" ")}`.toLowerCase().includes(search)),
  );
  return ok(destinations);
});
