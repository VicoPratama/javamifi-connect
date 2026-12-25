import { ArrowRight, MessagesSquare } from "lucide-react";
import Link from "next/link";
import { Accordion } from "@/components/ui/accordion";
import type { Banner, Faq, SiteContent } from "@/types";
import { CopyCode } from "./copy-code";

export function Promotions({ banners }: { banners: Banner[] }) {
  if (!banners.length) return null;
  return (
    <section aria-label="Promotions" className="bg-yellow text-navy">
      <div className="page grid divide-navy/20 max-md:divide-y md:grid-cols-2 md:divide-x">
        {banners.slice(0, 2).map((b) => (
          <div key={b.id} className="flex flex-wrap items-center justify-between gap-4 py-7 xl:flex-nowrap md:px-8 md:first:pl-0 md:last:pr-0">
            <div className="max-w-sm"><h2 className="text-h-sm font-bold">{b.title}</h2><p className="mt-1 text-sm">{b.body}</p></div>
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

export function VoicesAndFaq({ testimonials, faqs }: { testimonials: SiteContent["testimonials"]; faqs: Faq[] }) {
  return (
    <section className="border-t bg-surface py-20 dark:bg-canvas lg:py-28">
      <div className="page grid gap-14 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-7">
          <h2 className="text-h-lg font-bold">Questions before you fly</h2>
          <Accordion items={faqs.slice(0, 5)} className="mt-8" />
          <Link href="/help" className="mt-5 inline-flex items-center gap-1.5 font-semibold text-link">Visit the Help Center <ArrowRight className="size-4" /></Link>
        </div>
        {testimonials.length > 0 && (
          <div className="rounded-xl bg-canvas p-7 dark:bg-surface sm:p-9 lg:col-span-5 lg:self-start">
            <h2 className="text-h-md font-bold">What a trip could sound like</h2>
            <p className="mt-2 flex items-center gap-2 text-sm text-fg-2"><MessagesSquare className="size-4 shrink-0" aria-hidden />Sample quotes written for this demo, not real reviews.</p>
            <div className="mt-7 grid gap-7">
              {testimonials.map((t) => (
                <figure key={t.quote}>
                  <blockquote className="font-display text-title font-semibold leading-snug">“{t.quote}”</blockquote>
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
