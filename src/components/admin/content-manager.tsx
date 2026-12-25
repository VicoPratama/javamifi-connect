"use client";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";
import type { Banner, Faq, SiteContent } from "@/types";
import { DeleteButton, ImageField, PageHead, Panel, useSave } from "./parts";

interface Pick { id: string; name: string; isFeatured: boolean; status: string }
interface Props { site: SiteContent; faqs: Faq[]; banners: Banner[]; destinations: Pick[]; products: Pick[] }
const TOPICS = { esim: "eSIM and Travel SIM", device: "Phones and Pocket WiFi", orders: "Orders and payment", general: "About this store" };

function Hero({ hero }: { hero: SiteContent["hero"] }) {
  const { save, busy, errors } = useSave();
  const [image, setImage] = useState(hero.imageUrl);
  return (
    <Panel title="Homepage hero"><form noValidate className="grid gap-5 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void save("/api/admin/content", { method: "PATCH", body: { hero: { ...Object.fromEntries(new FormData(e.currentTarget)), imageUrl: image } } }, "Hero updated"); }}>
      <Field label="Headline" error={errors["hero.headline"]}>{(a) => <Input {...a} name="headline" defaultValue={hero.headline} />}</Field><Field label="Accent line (yellow)" error={errors["hero.headlineAccent"]}>{(a) => <Input {...a} name="headlineAccent" defaultValue={hero.headlineAccent} />}</Field>
      <Field label="Supporting text" error={errors["hero.subtext"]} className="sm:col-span-2">{(a) => <Textarea {...a} name="subtext" defaultValue={hero.subtext} />}</Field>
      <div className="sm:col-span-2"><ImageField value={image} onChange={setImage} error={errors["hero.imageUrl"]} /></div><Button type="submit" loading={busy} className="w-fit">Save hero</Button>
    </form></Panel>
  );
}

function Featured({ title, field, items, max }: { title: string; field: "featuredDestinationIds" | "featuredProductIds"; items: Pick[]; max: number }) {
  const { save, busy } = useSave();
  const [ids, setIds] = useState(items.filter((i) => i.isFeatured).map((i) => i.id));
  return <Panel title={title}><div className="grid gap-x-4 sm:grid-cols-2">{items.map((i) => <Checkbox key={i.id} label={i.status === "active" ? i.name : `${i.name} (${i.status})`} checked={ids.includes(i.id)} disabled={!ids.includes(i.id) && ids.length >= max} onChange={(e) => setIds((v) => (e.target.checked ? [...v, i.id] : v.filter((x) => x !== i.id)))} />)}</div><div className="mt-4 flex items-center gap-4"><Button loading={busy} onClick={() => save("/api/admin/content", { method: "PATCH", body: { [field]: ids } }, `${title} updated`)}>Save selection</Button><span className="text-[13px] text-fg-3">{ids.length} of {max} chosen</span></div></Panel>;
}

function Testimonials({ items }: { items: SiteContent["testimonials"] }) {
  const { save, busy, errors } = useSave();
  const [rows, setRows] = useState(items.map((t, key) => ({ ...t, key })));
  const edit = (key: number, change: Partial<SiteContent["testimonials"][number]>) => setRows((r) => r.map((x) => (x.key === key ? { ...x, ...change } : x)));
  return (
    <Panel title="Sample quotes" action={<Button size="sm" variant="soft" disabled={rows.length >= 6} onClick={() => setRows((r) => [...r, { quote: "", name: "", context: "", key: Math.max(0, ...r.map((x) => x.key)) + 1 }])}><Plus className="size-4" />Add quote</Button>}>
      <p className="mb-4 text-[13px] text-fg-3">The homepage labels this section as sample quotes, not real reviews.</p>
      <ul className="grid gap-5">{rows.map((t, i) => <li key={t.key} className="grid gap-3 border-b pb-5 sm:grid-cols-2"><Field label="Quote" error={errors[`testimonials.${i}.quote`]} className="sm:col-span-2">{(a) => <Textarea {...a} rows={2} value={t.quote} onChange={(e) => edit(t.key, { quote: e.target.value })} />}</Field><Field label="Name" error={errors[`testimonials.${i}.name`]}>{(a) => <Input {...a} value={t.name} onChange={(e) => edit(t.key, { name: e.target.value })} />}</Field><div className="flex items-end gap-2"><Field label="Context" error={errors[`testimonials.${i}.context`]} className="flex-1">{(a) => <Input {...a} value={t.context} onChange={(e) => edit(t.key, { context: e.target.value })} />}</Field><Button variant="ghost" size="icon" aria-label={`Remove quote ${i + 1}`} onClick={() => setRows((r) => r.filter((x) => x.key !== t.key))}><Trash2 className="size-4" /></Button></div></li>)}</ul>
      <Button className="mt-5" loading={busy} onClick={() => save("/api/admin/content", { method: "PATCH", body: { testimonials: rows.map(({ quote, name, context }) => ({ quote, name, context })) } }, "Quotes updated")}>Save quotes</Button>
    </Panel>
  );
}

function Footer({ footer }: { footer: SiteContent["footer"] }) {
  const { save, busy, errors } = useSave();
  return <Panel title="Footer"><form noValidate className="grid gap-5" onSubmit={(e) => { e.preventDefault(); void save("/api/admin/content", { method: "PATCH", body: { footer: Object.fromEntries(new FormData(e.currentTarget)) } }, "Footer updated"); }}><Field label="Tagline" error={errors["footer.tagline"]}>{(a) => <Input {...a} name="tagline" defaultValue={footer.tagline} />}</Field><Field label="Note" error={errors["footer.note"]}>{(a) => <Input {...a} name="note" defaultValue={footer.note} />}</Field><Button type="submit" loading={busy} className="w-fit">Save footer</Button></form></Panel>;
}

export function ContentManager({ site, faqs, banners, destinations, products }: Props) {
  const [faq, setFaq] = useState<Faq | null | undefined>(), [banner, setBanner] = useState<Banner | null | undefined>();
  const { save, busy, errors, setErrors } = useSave();
  const close = () => { setFaq(undefined); setBanner(undefined); setErrors({}); };
  const submit = (kind: "faqs" | "banners", current: { id: string } | null | undefined) => async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (await save(current ? `/api/admin/${kind}/${current.id}` : `/api/admin/${kind}`, { method: current ? "PATCH" : "POST", body: { ...Object.fromEntries(f), isActive: f.has("isActive") } }, kind === "faqs" ? "FAQ saved" : "Banner saved")) close();
  };
  const row = "flex items-center justify-between gap-4 py-3";
  return (
    <>
      <PageHead title="Content" text="Changes appear in the store as soon as you save." />
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
        <div className="grid grid-cols-1 gap-5">
          <Hero hero={site.hero} />
          <Panel title="Promotional banners" action={<Button size="sm" variant="soft" onClick={() => setBanner(null)}><Plus className="size-4" />New banner</Button>}><p className="mb-2 text-[13px] text-fg-3">The homepage shows the first two active banners.</p><ul className="divide-y divide-line">{banners.map((b) => <li key={b.id} className={row}><span className="min-w-0"><span className="block font-semibold">{b.title}</span><span className="block truncate text-sm text-fg-3">{b.body}</span></span><span className="flex shrink-0 items-center">{!b.isActive && <Badge tone="neutral" className="mr-2">Hidden</Badge>}<Button variant="ghost" size="icon-sm" aria-label={`Edit ${b.title}`} onClick={() => setBanner(b)}><Pencil className="size-4" /></Button><DeleteButton url={`/api/admin/banners/${b.id}`} name={b.title} /></span></li>)}</ul></Panel>
          <Testimonials items={site.testimonials} />
        </div>
        <div className="grid grid-cols-1 gap-5">
          <Featured title="Featured destinations" field="featuredDestinationIds" items={destinations} max={6} />
          <Featured title="Featured products" field="featuredProductIds" items={products} max={3} />
          <Panel title="FAQs" action={<Button size="sm" variant="soft" onClick={() => setFaq(null)}><Plus className="size-4" />New FAQ</Button>}><ul className="divide-y divide-line">{faqs.map((f) => <li key={f.id} className={row}><span className="min-w-0"><span className="block font-semibold">{f.question}</span><span className="text-[13px] text-fg-3">{TOPICS[f.topic as keyof typeof TOPICS]}</span></span><span className="flex shrink-0 items-center">{!f.isActive && <Badge tone="neutral" className="mr-2">Hidden</Badge>}<Button variant="ghost" size="icon-sm" aria-label={`Edit ${f.question}`} onClick={() => setFaq(f)}><Pencil className="size-4" /></Button><DeleteButton url={`/api/admin/faqs/${f.id}`} name="this FAQ" /></span></li>)}</ul></Panel>
          <Footer footer={site.footer} />
        </div>
      </div>
      <Dialog open={faq !== undefined} onOpenChange={(o) => !o && close()} title={faq ? "Edit FAQ" : "New FAQ"}><form key={faq?.id ?? "new"} noValidate onSubmit={submit("faqs", faq)} className="grid gap-5">
        <Field label="Question" error={errors.question}>{(a) => <Input {...a} name="question" defaultValue={faq?.question} />}</Field><Field label="Answer" error={errors.answer}>{(a) => <Textarea {...a} name="answer" rows={5} defaultValue={faq?.answer} />}</Field>
        <div className="grid grid-cols-[1fr_7rem] gap-3"><Field label="Topic" error={errors.topic}>{(a) => <Select {...a} name="topic" defaultValue={faq?.topic ?? "general"}>{Object.entries(TOPICS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>}</Field><Field label="Sort order" error={errors.sortOrder}>{(a) => <Input {...a} name="sortOrder" type="number" min={0} defaultValue={faq?.sortOrder ?? 100} />}</Field></div>
        <Checkbox label="Visible in the store" name="isActive" defaultChecked={faq?.isActive ?? true} /><Button type="submit" loading={busy}>Save FAQ</Button>
      </form></Dialog>
      <Dialog open={banner !== undefined} onOpenChange={(o) => !o && close()} title={banner ? "Edit banner" : "New banner"}><form key={banner?.id ?? "new"} noValidate onSubmit={submit("banners", banner)} className="grid gap-5">
        <Field label="Title" error={errors.title}>{(a) => <Input {...a} name="title" defaultValue={banner?.title} />}</Field><Field label="Text" error={errors.body}>{(a) => <Textarea {...a} name="body" rows={2} defaultValue={banner?.body} />}</Field>
        <div className="grid grid-cols-2 gap-3"><Field label="Link label" error={errors.ctaLabel}>{(a) => <Input {...a} name="ctaLabel" defaultValue={banner?.ctaLabel} />}</Field><Field label="Link" error={errors.ctaHref}>{(a) => <Input {...a} name="ctaHref" defaultValue={banner?.ctaHref} placeholder="/products" />}</Field><Field label="Coupon code" error={errors.couponCode}>{(a) => <Input {...a} name="couponCode" defaultValue={banner?.couponCode ?? ""} />}</Field><Field label="Sort order" error={errors.sortOrder}>{(a) => <Input {...a} name="sortOrder" type="number" min={0} defaultValue={banner?.sortOrder ?? 100} />}</Field></div>
        <Checkbox label="Visible in the store" name="isActive" defaultChecked={banner?.isActive ?? true} /><Button type="submit" loading={busy}>Save banner</Button>
      </form></Dialog>
    </>
  );
}
