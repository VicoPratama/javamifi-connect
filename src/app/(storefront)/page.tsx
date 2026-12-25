import { WorldMap } from "@/components/connectivity-map/WorldMap";
import { toMapDestinations } from "@/components/connectivity-map/map-server";
import { DestinationShowcase } from "@/components/storefront/destination-showcase";
import { FeaturedPlans } from "@/components/storefront/featured-plans";
import { Hero } from "@/components/storefront/hero";
import { ConciergeBanner, Promotions, VoicesAndFaq, WhyAndHow } from "@/components/storefront/sections";
import { getDestinations, getProducts } from "@/services/catalog";
import { getBanners, getFaqs, getSiteContent } from "@/services/content";

export default async function HomePage() {
  const [content, destinations, products, banners, faqs] = await Promise.all([getSiteContent(), getDestinations(), getProducts(), getBanners(), getFaqs()]);
  const available = destinations.filter((d) => d.productCount > 0);
  return (
    <>
      <Hero content={content.hero} destinations={available} />
      <DestinationShowcase destinations={available.filter((d) => d.isFeatured)} total={available.length} />
      <section id="map" className="border-y bg-surface py-20 lg:py-28">
        <div className="page">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-x-12 gap-y-4 lg:mb-10">
            <h2 className="text-h-lg font-bold lg:text-display-lg">One map, every connection.</h2>
            <p className="max-w-md text-base text-fg-2">Choose a point to see its plans. Drag to pan, and use the buttons or a pinch to zoom.</p>
          </div>
          <WorldMap destinations={toMapDestinations(available, products)} initialCode="JP" />
        </div>
      </section>
      <Promotions banners={banners} />
      <FeaturedPlans products={arrange(products.filter((p) => p.isFeatured))} />
      <WhyAndHow />
      <ConciergeBanner />
      <VoicesAndFaq testimonials={content.testimonials} faqs={faqs} />
    </>
  );
}

/** Puts a Pocket WiFi plan in the highlighted middle card when one is featured. */
function arrange<T extends { categorySlug: string }>(featured: T[]) {
  const wifi = featured.find((p) => p.categorySlug === "pocket-wifi");
  const others = featured.filter((p) => p !== wifi);
  return wifi && others.length ? [others[others.length > 1 ? 1 : 0], wifi, ...others.filter((_, i) => i !== (others.length > 1 ? 1 : 0))] : featured;
}
