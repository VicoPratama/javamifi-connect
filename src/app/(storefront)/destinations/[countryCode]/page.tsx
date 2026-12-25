import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PlansByCategory } from "@/components/products/plans-by-category";
import { Badge } from "@/components/ui/badge";
import { Flag, Media } from "@/components/ui/media";
import { getCountry } from "@/lib/external-api/countries";
import { formatIdr } from "@/lib/utils";
import { getDestination, getProducts } from "@/services/catalog";

type Props = { params: Promise<{ countryCode: string }> };

const SOURCE = { restcountries: "REST Countries", "countries.dev": "countries.dev", stale: "a saved copy of the country API", unavailable: "our catalogue, because the country API is not answering" };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await getDestination((await params).countryCode);
  return d ? { title: `${d.name} travel data plans`, description: d.description.slice(0, 155) } : { title: "Destination not found" };
}

export default async function DestinationPage({ params }: Props) {
  const { countryCode } = await params;
  const d = await getDestination(countryCode);
  if (!d) notFound();
  const [country, all] = await Promise.all([getCountry(d.code), getProducts()]);
  const products = all.filter((p) => p.destinations.some((x) => x.code === d.code));
  const info = country.data;
  const facts = [
    ["Capital", info?.capital ?? d.capital],
    ["Region", info?.region || d.region],
    ["Currency", info?.currencies.map((c) => `${c.name} (${c.code})`).join(", ") || d.currencyCode],
    ["Network (demo)", [d.networkProvider, d.networkType].filter(Boolean).join(", ") || null],
  ].filter((f): f is [string, string] => Boolean(f[1]));

  return (
    <>
      <section className="relative isolate flex min-h-[26rem] flex-col justify-end bg-navy text-white lg:min-h-[30rem]">
        <Media src={d.imageUrl} alt={`${d.name}, ${d.region}`} fill preload sizes="max(100vw, 760px)" className="-z-10 object-cover" />
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-navy via-navy/45 to-navy/25" />
        <div className="page pb-10 pt-24">
          <Breadcrumbs items={[{ label: "Destinations", href: "/destinations" }, { label: d.name }]} />
          <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <h1 className="flex items-center gap-4 text-display-lg font-extrabold lg:text-display-xl"><Flag code={d.code} className="h-8 w-auto rounded-sm lg:h-12" />{d.name}</h1>
              <p className="mt-3 text-lg text-ice">{d.headline}</p>
            </div>
            {d.startingPrice !== null && <p className="rounded-lg border border-yellow/40 bg-navy/85 px-5 py-3 text-sm text-ice">Plans from<span className="num block text-h-lg font-bold text-yellow">{formatIdr(d.startingPrice)}</span></p>}
          </div>
        </div>
      </section>
      <div className="page py-12 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="text-h-lg font-bold">Staying online in {d.name}</h2>
            <p className="mt-4 max-w-[65ch] text-base text-fg-2">{d.description}</p>
            {d.cities.length > 0 && <div className="mt-6 flex flex-wrap gap-2">{d.cities.map((c) => <Badge key={c} className="px-3 py-1.5 text-[13px]">{c}</Badge>)}</div>}
          </div>
          <aside aria-label="Country information" className="rounded-xl border bg-surface p-6 lg:col-span-5">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-5">{facts.map(([k, v]) => <div key={k}><dt className="text-[13px] text-fg-3">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>
            <p data-testid="country-source" data-source={country.source} className="mt-5 border-t pt-4 text-[13px] text-fg-3">Country facts from {SOURCE[country.source]}. Network and prices are demonstration data.</p>
          </aside>
        </div>
        {products.length > 0 && <PlansByCategory products={products} destination={d.name} />}
        {!products.length && <p className="mt-14 rounded-xl border bg-surface p-8 text-fg-2">There are no plans on sale for {d.name} right now.</p>}
      </div>
    </>
  );
}
