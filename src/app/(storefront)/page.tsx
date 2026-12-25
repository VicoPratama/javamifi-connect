import { WorldMap } from "@/components/connectivity-map/WorldMap";
import { toMapDestinations } from "@/components/connectivity-map/map-server";
import { FeaturedPlans } from "@/components/storefront/featured-plans";
import { Hero } from "@/components/storefront/hero";
import { HowItWorks } from "@/components/storefront/how-it-works";
import { ConciergeBanner, Promotions, ThreeWays, VoicesAndFaq } from "@/components/storefront/sections";
import { SplitCost } from "@/components/storefront/split-cost";
import { splitOptions } from "@/lib/utils/split";
import { getDestinations, getProducts } from "@/services/catalog";
import { getBanners, getFaqs, getSiteContent } from "@/services/content";

export default async function HomePage() {
  const [content, destinations, products, banners, faqs] = await Promise.all([getSiteContent(), getDestinations(), getProducts(), getBanners(), getFaqs()]);
  const available = destinations.filter((d) => d.productCount > 0);
  return (
    <>
      <Hero content={content.hero} destinations={available} />
      <ThreeWays products={products} />
      <FeaturedPlans products={products} photos={Object.fromEntries(destinations.map((d) => [d.code, d.imageUrl]))} />
      <SplitCost options={splitOptions(products)} />
      <section id="map" className="border-y bg-surface py-18 lg:py-24">
        <div className="page">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-x-12 gap-y-4 lg:mb-10">
            <h2 className="text-h-lg font-normal lg:text-display-md">One map, <span className="font-extrabold">every connection</span></h2>
            <p className="max-w-md text-base text-fg-2">Choose a point to see its plans. Drag to pan, and use the buttons or a pinch to zoom.</p>
          </div>
          <WorldMap destinations={toMapDestinations(available, products)} initialCode="JP" />
        </div>
      </section>
      <HowItWorks />
      <ConciergeBanner />
      <Promotions banners={banners} />
      <VoicesAndFaq testimonials={content.testimonials} faqs={faqs} />
    </>
  );
}
