import { CircleCheck } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PlanConfigurator } from "@/components/products/plan-configurator";
import { ProductCard } from "@/components/products/product-card";
import { Accordion } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Flag, Media } from "@/components/ui/media";
import { getProduct, getProducts } from "@/services/catalog";
import { getFaqs } from "@/services/content";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ variant?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  return p ? { title: p.name, description: p.tagline } : { title: "Plan not found" };
}

export default async function ProductPage({ params, searchParams }: Props) {
  const [{ slug }, { variant }] = await Promise.all([params, searchParams]);
  const [p, all, faqs] = await Promise.all([getProduct(slug), getProducts(), getFaqs()]);
  if (!p) notFound();
  const topics = p.categorySlug === "pocket-wifi" ? ["device", "general"] : ["esim", "general"];
  const questions = faqs.filter((f) => topics.includes(f.topic)).slice(0, 5);
  const primary = p.destinations.find((d) => d.isPrimary) ?? p.destinations[0];
  const related = all.filter((x) => x.id !== p.id && x.destinations.some((d) => d.code === primary?.code)).slice(0, 3);
  const specs = [["Type", p.categoryName], ["Network (demo)", p.networkProvider ?? "Varies by country"], ["Generation (demo)", p.networkType ?? "Varies"], ["Hotspot", p.hotspot ? "Included" : "Not included"]];

  return (
    <div className="page py-8 lg:py-12">
      <Breadcrumbs className="text-fg-2" items={[{ label: "Plans", href: "/products" }, { label: p.categoryName, href: `/products?category=${p.categorySlug}` }, { label: p.name }]} />
      <div className="mt-6 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-14">
        <div className="grid gap-6">
          <div>
            <h1 className="text-display-md font-bold lg:text-display-lg">{p.name}</h1>
            <p className="mt-2 text-lg text-fg-2">{p.tagline}</p>
            <div className="relative mt-6 aspect-[16/10] overflow-hidden rounded-lg bg-surface-3">
              <Media src={p.imageUrl} alt={p.categorySlug === "pocket-wifi" ? "Pocket WiFi hotspot device" : `Scene from ${primary?.name ?? "the destination"}`} fill preload sizes="(min-width:1024px) 820px, 100vw" className="object-cover" />
              {p.badge && <Badge tone="yellow" className="absolute left-0 top-5 rounded-l-none px-3 py-1.5 text-[13px]">{p.badge}</Badge>}
            </div>
            <dl className="grid grid-cols-2 gap-x-6 border-b sm:grid-cols-4">{specs.map(([k, v]) => <div key={k} className="py-4"><dt className="text-[13px] text-fg-3">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>
          </div>
          <div>
            <p className="max-w-[68ch] text-base text-fg-2">{p.description}</p>
            <ul className="mt-5 flex flex-wrap gap-x-7 gap-y-2.5">{p.features.map((f) => <li key={f} className="flex items-center gap-2 font-semibold"><CircleCheck className="size-4.5 text-success" aria-hidden />{f}</li>)}</ul>
            {p.destinations.length > 1 && <ul aria-label="Included destinations" className="mt-5 flex flex-wrap gap-2">{p.destinations.map((d) => <li key={d.code} className="flex items-center gap-2 pr-3 text-sm font-semibold"><Flag code={d.code} className="h-3 w-auto rounded-[1px]" />{d.name}</li>)}</ul>}
          </div>
        </div>
        <PlanConfigurator key={`${p.id}-${variant ?? ""}`} product={p} initialVariant={variant} />
        <section aria-labelledby="activation" className="border-t pt-8 lg:col-start-1">
          <h2 id="activation" className="text-h-md font-bold">{p.categorySlug === "pocket-wifi" ? "Pickup and setup" : "How to activate"}</h2>
          <ol className="mt-5 grid gap-5">{p.activationSteps.map((s, i) => <li key={s} className="flex gap-4"><span className="num w-6 shrink-0 text-title font-bold text-link">{i + 1}.</span><p>{s}</p></li>)}</ol>
        </section>
        <section aria-labelledby="devices" className="border-t pt-8 lg:col-start-1">
          <h2 id="devices" className="text-h-md font-bold">Supported devices</h2>
          <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">{p.supportedDevices.map((d) => <li key={d} className="flex gap-2.5"><CircleCheck className="mt-0.5 size-4.5 shrink-0 text-success" aria-hidden />{d}</li>)}</ul>
          <p className="mt-4 text-[13px] text-fg-3">The phone must be carrier-unlocked. Regional models can differ, so check your phone settings before you order.</p>
        </section>
        {questions.length > 0 && <section aria-labelledby="faq" className="lg:col-start-1"><h2 id="faq" className="mb-4 text-h-md font-bold">Common questions</h2><Accordion items={questions} /></section>}
      </div>
      {related.length > 0 && <section aria-labelledby="related" className="mt-16"><h2 id="related" className="mb-6 text-h-md font-bold">Other plans for {primary?.name}</h2><div className="border-t-2 border-fg">{related.map((r) => <ProductCard key={r.id} product={r} />)}</div></section>}
    </div>
  );
}
