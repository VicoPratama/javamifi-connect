import { WorldMap } from "@/components/connectivity-map/WorldMap";
import { toMapDestinations } from "@/components/connectivity-map/map-server";
import { DestinationShowcase } from "@/components/storefront/destination-showcase";
import { FeaturedPlans } from "@/components/storefront/featured-plans";
import { Hero } from "@/components/storefront/hero";
import { ConciergeBanner, Promotions, VoicesAndFaq, WhyAndHow } from "@/components/storefront/sections";
import { cheapestOffers, pricesByType } from "@/lib/utils/offers";
import { getDestinations, getProducts } from "@/services/catalog";
import { getBanners, getFaqs, getSiteContent } from "@/services/content";
import type { Product } from "@/types";

export default async function HomePage() {
  const [content, destinations, products, banners, faqs] = await Promise.all([getSiteContent(), getDestinations(), getProducts(), getBanners(), getFaqs()]);
  const available = destinations.filter((d) => d.productCount > 0);
  return (
    <>
      <Hero content={content.hero} offers={cheapestOffers(products)} destinations={available.map(({ code, name, region, capital, cities, startingPrice, imageUrl }) => ({ code, name, region, capital, cities, startingPrice, imageUrl }))} />
      <Promotions banners={banners} />
      <DestinationShowcase rows={available.map((d) => ({ code: d.code, name: d.name, capital: d.capital, headline: d.headline, imageUrl: d.imageUrl, network: d.networkProvider, prices: pricesByType(products, d.code) }))} />
      <FeaturedPlans products={onePerType(products.filter((p) => p.isFeatured))} />
      <section id="map" aria-labelledby="map-title" className="page py-16 lg:py-24">
        <h2 id="map-title" className="text-h-lg font-bold lg:text-display-md">Where our plans work</h2>
        <p className="mb-6 mt-3 max-w-xl text-base text-fg-2">Pick a country to see what is on sale there. Drag to move, and use the buttons, a pinch or Ctrl and scroll to zoom.</p>
        <WorldMap destinations={toMapDestinations(available, products)} initialCode="JP" />
      </section>
      <ConciergeBanner />
      <WhyAndHow from={Object.fromEntries(["esim", "pocket-wifi", "travel-sim"].map((slug) => [slug, lowest(products, slug)]))} />
      <div className="border-t"><VoicesAndFaq testimonials={content.testimonials} faqs={faqs} /></div>
    </>
  );
}

const lowest = (products: Product[], slug: string) => {
  const prices = products.filter((p) => p.categorySlug === slug).flatMap((p) => p.variants.map((v) => v.price));
  return prices.length ? Math.min(...prices) : null;
};

/** Leads with one featured plan of each type, then fills up in CMS order. */
function onePerType(featured: Product[]) {
  const first = featured.filter((p, i) => featured.findIndex((x) => x.categorySlug === p.categorySlug) === i);
  return [...first, ...featured.filter((p) => !first.includes(p))];
}
