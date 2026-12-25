import { WorldMap } from "@/components/connectivity-map/WorldMap";
import { toMapDestinations } from "@/components/connectivity-map/map-server";
import { AskAssistant } from "@/components/storefront/ask-assistant";
import { DestinationShowcase } from "@/components/storefront/destination-showcase";
import { FeaturedPlans } from "@/components/storefront/featured-plans";
import { Hero } from "@/components/storefront/hero";
import { HowItWorks } from "@/components/storefront/how-it-works";
import { Promotions, VoicesAndFaq } from "@/components/storefront/sections";
import { toTripPlans } from "@/lib/utils/trip";
import { getDestinations, getProducts } from "@/services/catalog";
import { getBanners, getFaqs, getSiteContent } from "@/services/content";

export default async function HomePage() {
  const [content, destinations, products, banners, faqs] = await Promise.all([getSiteContent(), getDestinations(), getProducts(), getBanners(), getFaqs()]);
  const available = destinations.filter((d) => d.productCount > 0);
  return (
    <>
      <Hero content={content.hero} destinations={available} plans={toTripPlans(products)} />
      <DestinationShowcase destinations={available.filter((d) => d.isFeatured)} total={available.length} />
      <section id="map" className="border-y bg-surface py-20 lg:py-28">
        <div className="page">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-x-12 gap-y-4 lg:mb-10">
            <h2 className="text-h-lg font-bold lg:text-display-md">One map, every connection.</h2>
            <p className="max-w-md text-base text-fg-2">Choose a point to see its plans. Drag to pan, and use the buttons or a pinch to zoom.</p>
          </div>
          <WorldMap destinations={toMapDestinations(available, products)} initialCode="JP" />
        </div>
      </section>
      <Promotions banners={banners} />
      <FeaturedPlans products={arrange(products.filter((p) => p.isFeatured))} />
      <HowItWorks photo={content.hero.imageUrl} />
      <AskAssistant />
      <VoicesAndFaq testimonials={content.testimonials} faqs={faqs} />
    </>
  );
}

/** Puts a Pocket WiFi plan in the highlighted middle card when one is featured. */
function arrange<T extends { categorySlug: string }>(featured: T[]) {
  const wifi = featured.find((p) => p.categorySlug === "pocket-wifi");
  const others = featured.filter((p) => p !== wifi);
  const middle = others.length > 1 ? 1 : 0;
  return wifi && others.length ? [others[middle], wifi, ...others.filter((_, i) => i !== middle)] : featured;
}
