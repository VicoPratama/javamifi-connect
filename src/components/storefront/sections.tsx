import { ArrowRight, MessagesSquare, Sparkles } from "lucide-react";
import Link from "next/link";
import { PhoneArt, PocketWifiArt, Rings, SimArt } from "@/components/products/product-art";
import { Accordion } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Media } from "@/components/ui/media";
import { cn, formatIdr } from "@/lib/utils";
import { fromPrice } from "@/lib/utils/product";
import type { Banner, Faq, Product, SiteContent } from "@/types";
import { CopyCode } from "./copy-code";

const AIRPORT = "https://images.unsplash.com/photo-1772466104938-d9e6b6197cdb?auto=format&fit=crop&w=1600&q=80";

const WAYS = [
  { slug: "pocket-wifi", title: "Pocket WiFi", text: "One hotspot for the group. Up to 5 phones, tablets and laptops at once.", fit: "Families and groups", card: "bg-sky text-navy", ring: "text-white/20", art: <PocketWifiArt className="absolute -top-8 right-6 h-48 rotate-6" /> },
  { slug: "esim", title: "eSIM", text: "Scan a code before you fly. Nothing to carry, nothing to return.", fit: "Solo trips, newer phones", card: "bg-yellow text-navy", ring: "text-navy/6", art: <PhoneArt className="absolute -top-10 right-7 h-52 -rotate-6" /> },
  { slug: "travel-sim", title: "Travel SIM", text: "A physical card for any unlocked phone, ready before departure.", fit: "Phones without eSIM", card: "bg-navy text-white dark:bg-surface-2", ring: "text-sky/20", art: <SimArt className="absolute -top-12 right-4 h-28 rotate-6 xl:-top-8 xl:h-32" /> },
];

export function ThreeWays({ products }: { products: Product[] }) {
  return (
    <section className="py-18 lg:py-24">
      <div className="page">
        <h2 className="max-w-2xl text-h-lg font-normal lg:text-display-md">Three ways to get online. <span className="block font-extrabold">Pick the one that fits.</span></h2>
        <ul className="mt-16 grid gap-14 lg:grid-cols-3 lg:gap-6">
          {WAYS.map((w) => {
            const prices = products.filter((p) => p.categorySlug === w.slug && p.variants.length).map(fromPrice);
            return (
              <li key={w.slug} className={cn("group relative flex min-h-72 flex-col rounded-xl p-6 sm:p-7", w.card)}>
                <span aria-hidden className="absolute inset-0 overflow-hidden rounded-xl"><Rings className={cn("bottom-0 right-0 size-80", w.ring)} /></span>
                <span aria-hidden className="transition-transform duration-300 ease-out-soft group-hover:-translate-y-1.5">{w.art}</span>
                <div className="relative flex flex-1 flex-col">
                  <h3 className="text-h-md font-extrabold">{w.title}</h3>
                  <p className="mt-1 text-sm font-semibold">{w.fit}</p>
                  <p className="mt-4 max-w-[11rem]">{w.text}</p>
                  <div className="mt-auto flex flex-wrap items-end justify-between gap-4 pt-8">
                    {prices.length > 0 && <p className="text-sm">From<span className="num block text-h-md font-bold leading-tight">{formatIdr(Math.min(...prices))}</span></p>}
                    <Button asChild variant="white"><Link href={`/products?category=${w.slug}`} aria-label={`See plans: ${w.title}`}>See plans <ArrowRight className="size-4" /></Link></Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export function Promotions({ banners }: { banners: Banner[] }) {
  if (!banners.length) return null;
  return (
    <section aria-label="Promotions" className="bg-yellow text-navy">
      <div className="page grid divide-navy/20 max-md:divide-y md:grid-cols-2 md:divide-x">
        {banners.slice(0, 2).map((b) => (
          <div key={b.id} className="flex flex-wrap items-center justify-between gap-4 py-7 xl:flex-nowrap md:px-8 md:first:pl-0 md:last:pr-0">
            <div className="max-w-sm"><h2 className="text-h-sm font-extrabold">{b.title}</h2><p className="mt-1 text-sm">{b.body}</p></div>
            <div className="flex shrink-0 items-center gap-4">
              {b.couponCode && <CopyCode code={b.couponCode} />}
              {b.ctaHref && <Link href={b.ctaHref} className="flex items-center gap-1 text-sm font-bold underline-offset-4 hover:underline focus-visible:outline-navy">{b.ctaLabel || "See plans"} <ArrowRight className="size-4" /></Link>}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function ConciergeBanner() {
  return (
    <section className="bg-navy text-white dark:bg-surface">
      <div className="page grid lg:grid-cols-2 lg:gap-16">
        <div className="relative min-h-72 max-lg:-mx-[clamp(1rem,4vw,1.5rem)] lg:min-h-[30rem]"><Media src={AIRPORT} alt="Traveler on the phone in front of an airport departures board" fill sizes="(min-width:1024px) 800px, max(100vw, 480px)" className="object-cover object-[80%_50%]" /></div>
        <div className="py-12 lg:self-center lg:py-20">
          <h2 className="text-h-lg font-normal lg:text-display-md">Not sure how much data? <span className="block font-extrabold">Just describe the trip.</span></h2>
          <div className="mt-7 grid gap-3">
            <p className="ml-auto w-fit max-w-md rounded-lg rounded-br-none bg-sky px-5 py-3.5 text-navy">I’m traveling to Japan for 7 days. I use Google Maps, Instagram and video calls.</p>
            <p className="w-fit max-w-md rounded-lg rounded-bl-none bg-white/10 px-5 py-3.5">The travel assistant estimates the data you need, then compares plans from our catalogue and says why each one fits.</p>
          </div>
          <Button asChild variant="yellow" size="lg" className="mt-8"><Link href="/travel-assistant"><Sparkles className="size-4.5" />Ask the assistant</Link></Button>
        </div>
      </div>
    </section>
  );
}

export function VoicesAndFaq({ testimonials, faqs }: { testimonials: SiteContent["testimonials"]; faqs: Faq[] }) {
  return (
    <section className="border-t bg-surface py-18 dark:bg-canvas lg:py-24">
      <div className="page grid gap-14 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-7">
          <h2 className="text-h-lg font-extrabold">Questions before you fly</h2>
          <Accordion items={faqs.slice(0, 5)} className="mt-8" />
          <Link href="/help" className="mt-5 inline-flex items-center gap-1.5 font-semibold text-link">Visit the Help Center <ArrowRight className="size-4" /></Link>
        </div>
        {testimonials.length > 0 && (
          <div className="rounded-xl bg-canvas p-7 dark:bg-surface sm:p-9 lg:col-span-5 lg:self-start">
            <h2 className="text-h-md font-extrabold">What a trip could sound like</h2>
            <p className="mt-2 flex items-center gap-2 text-sm text-fg-2"><MessagesSquare className="size-4 shrink-0" aria-hidden />Sample quotes written for this demo, not real reviews.</p>
            <div className="mt-7 grid gap-7">
              {testimonials.map((t) => (
                <figure key={t.quote}>
                  <blockquote className="font-display text-title leading-snug">“{t.quote}”</blockquote>
                  <figcaption className="mt-2 text-sm text-fg-2">{t.name}, {t.context}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
