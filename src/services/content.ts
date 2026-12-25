import "server-only";
import { cache } from "react";
import { db, type Tx } from "@/lib/db";
import type { Banner, Faq, SiteContent } from "@/types";

const DEFAULTS: SiteContent = {
  hero: {
    headline: "Your World.", headlineAccent: "Your Connection.", imageUrl: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1600&q=80",
    subtext: "Discover travel connectivity solutions and stay connected wherever your journey takes you.",
  },
  footer: { tagline: "Beyond connectivity.", note: "Demonstration build for a technical assessment." },
  testimonials: [],
};

export const contentQueries = {
  site: async (tx: Tx): Promise<SiteContent> => {
    const rows = await tx.query<{ key: string; value: never }>("select key, value from public.site_content");
    return { ...DEFAULTS, ...Object.fromEntries(rows.map((r) => [r.key, r.value])) };
  },
  faqs: (tx: Tx) =>
    tx.query<Faq>(`select id, question, answer, topic, is_active as "isActive", sort_order as "sortOrder" from public.faqs order by sort_order, created_at`),
  banners: (tx: Tx) =>
    tx.query<Banner>(
      `select id, title, body, cta_label as "ctaLabel", cta_href as "ctaHref", coupon_code as "couponCode",
         is_active as "isActive", sort_order as "sortOrder" from public.banners order by sort_order, created_at`),
};

export const getSiteContent = cache(() => db.anon(contentQueries.site));
export const getFaqs = cache(() => db.anon(contentQueries.faqs));
export const getBanners = cache(() => db.anon(contentQueries.banners));
