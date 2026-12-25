import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PlansByCategory } from "@/components/products/plans-by-category";
import { Button } from "@/components/ui/button";
import { Media } from "@/components/ui/media";
import { getCountry } from "@/lib/external-api/countries";
import { formatUsd, plural } from "@/lib/utils";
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
      <section className="grid border-b lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="flex flex-col px-[clamp(1rem,4vw,1.5rem)] py-8 lg:py-10 lg:pr-14 xl:pl-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))]">
          <Breadcrumbs className="text-fg-2" items={[{ label: "Destinations", href: "/destinations" }, { label: d.name }]} />
          <h1 className="mt-8 text-display-lg font-bold lg:mt-auto lg:pt-10 lg:text-display-xl">{d.name}</h1>
          <p className="mt-3 max-w-md text-h-sm font-semibold">{d.headline}</p>
          <p className="mt-3 max-w-md text-lg leading-relaxed text-fg-2">{d.description}</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 lg:mb-auto lg:pb-10">
            {d.startingPrice !== null && <p className="text-fg-2">Plans from <span className="num ml-1 text-h-lg font-bold text-fg">{formatUsd(d.startingPrice)}</span></p>}
            {products.length > 0 && <Button asChild variant="yellow" size="lg"><a href="#plans">See {plural(products.length, "plan")}</a></Button>}
          </div>
        </div>
        <div className="relative min-h-72 bg-surface-3 sm:min-h-96 lg:min-h-[34rem]"><Media src={d.imageUrl} alt={`${d.name}, ${d.region}`} fill preload sizes="(min-width:1024px) max(55vw, 960px), max(100vw, 600px)" className="object-cover" /></div>
      </section>
      <div className="page pb-16 lg:pb-24">
        <section aria-label="Country information" className="border-b py-6">
          <dl className="grid grid-cols-2 gap-x-8 gap-y-5 md:grid-cols-4">{facts.map(([k, v]) => <div key={k}><dt className="text-[13px] text-fg-3">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>
          <p data-testid="country-source" data-source={country.source} className="mt-4 text-[13px] text-fg-3">{d.cities.length > 0 && `Popular stops: ${d.cities.join(", ")}. `}Country facts from {SOURCE[country.source]}. Network and prices are demonstration data.</p>
        </section>
        {products.length > 0 && <PlansByCategory products={products} destination={d.name} />}
        {!products.length && <p className="mt-14 border-b pb-8 text-fg-2">There are no plans on sale for {d.name} right now.</p>}
      </div>
    </>
  );
}
