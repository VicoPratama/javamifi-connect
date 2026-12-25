"use client";
import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";
import type { Category, Destination, Product } from "@/types";
import { ImageField, lines, Panel, useSave } from "./parts";

interface VariantRow { key: string; id: string | null; dataGb: string; unlimited: boolean; validityDays: string; price: string; isDefault: boolean }
let rowId = 0;
const blank = (isDefault = false): VariantRow => ({ key: `n${rowId++}`, id: null, dataGb: "5", unlimited: false, validityDays: "7", price: "", isDefault });
const slugify = (v: string) => v.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function ProductForm({ product: p, categories, destinations }: { product?: Product; categories: Category[]; destinations: Pick<Destination, "code" | "name">[] }) {
  const router = useRouter();
  const { save, busy, errors } = useSave();
  const [name, setName] = useState(p?.name ?? "");
  const [slug, setSlug] = useState(p?.slug ?? "");
  const [image, setImage] = useState(p?.imageUrl ?? "/images/japan.webp");
  const [codes, setCodes] = useState<string[]>(p ? [...p.destinations].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary)).map((d) => d.code) : []);
  const [variants, setVariants] = useState<VariantRow[]>(() => p?.variants.map((v) => ({ key: v.id, id: v.id, dataGb: v.dataGb === null ? "" : String(v.dataGb), unlimited: v.dataGb === null, validityDays: String(v.validityDays), price: String(v.price), isDefault: v.isDefault })) ?? [blank(true)]);
  const edit = (key: string, change: Partial<VariantRow>) => setVariants((rows) => rows.map((r) => (r.key === key ? { ...r, ...change } : change.isDefault ? { ...r, isDefault: false } : r)));

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) ?? "");
    const body = {
      name, slug, categoryId: text("categoryId"), tagline: text("tagline"), description: text("description"), imageUrl: image, badge: text("badge"),
      networkProvider: text("networkProvider"), networkType: text("networkType"), hotspot: f.has("hotspot"), features: lines(text("features")), activationSteps: lines(text("activationSteps")),
      supportedDevices: lines(text("supportedDevices")), stock: text("stock").trim() === "" ? null : text("stock"), status: text("status"), isFeatured: f.has("isFeatured"), sortOrder: text("sortOrder") || 0,
      destinationCodes: codes, variants: variants.map((v) => ({ id: v.id, dataGb: v.unlimited ? null : v.dataGb, validityDays: v.validityDays, price: v.price, isDefault: v.isDefault })),
    };
    const saved = await save<{ id: string }>(p ? `/api/admin/products/${p.id}` : "/api/admin/products", { method: p ? "PATCH" : "POST", body }, p ? "Product saved" : "Product created");
    if (saved) router.push("/admin/products");
  };

  return (
    <form noValidate onSubmit={submit} className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
      <div className="grid grid-cols-1 gap-5">
        <Panel title="Basics"><div className="grid gap-5 sm:grid-cols-2">
          <Field label="Name" error={errors.name}>{(a) => <Input {...a} value={name} onChange={(e) => { if (!p && slug === slugify(name)) setSlug(slugify(e.target.value)); setName(e.target.value); }} />}</Field>
          <Field label="Slug" error={errors.slug} hint="Used in the product URL.">{(a) => <Input {...a} value={slug} onChange={(e) => setSlug(e.target.value)} />}</Field>
          <Field label="Tagline" error={errors.tagline} className="sm:col-span-2">{(a) => <Input {...a} name="tagline" defaultValue={p?.tagline} />}</Field>
          <Field label="Description" error={errors.description} className="sm:col-span-2">{(a) => <Textarea {...a} name="description" rows={4} defaultValue={p?.description} />}</Field>
          <div className="sm:col-span-2"><ImageField value={image} onChange={setImage} error={errors.imageUrl} /></div>
        </div></Panel>
        <Panel title="Plan options and prices" action={<Button size="sm" variant="soft" onClick={() => setVariants((r) => [...r, blank(!r.length)])}><Plus className="size-4" />Add option</Button>}>
          {errors.variants && <p role="alert" className="mb-3 text-sm text-danger">{errors.variants}</p>}
          <ul className="grid gap-3">{variants.map((v, i) => (
            <li key={v.key} data-testid="variant-row" className="grid grid-cols-2 items-end gap-3 border-b pb-3 last:border-0 sm:grid-cols-[1fr_auto_1fr_1fr_auto_auto]">
              <Field label="Data (GB)" error={errors[`variants.${i}.dataGb`]}>{(a) => <Input {...a} type="number" step="any" min={0} disabled={v.unlimited} value={v.unlimited ? "" : v.dataGb} placeholder={v.unlimited ? "Unlimited" : ""} onChange={(e) => edit(v.key, { dataGb: e.target.value })} />}</Field>
              <Checkbox label="Unlimited" checked={v.unlimited} onChange={(e) => edit(v.key, { unlimited: e.target.checked })} className="h-11" />
              <Field label="Validity (days)" error={errors[`variants.${i}.validityDays`]}>{(a) => <Input {...a} type="number" min={1} value={v.validityDays} onChange={(e) => edit(v.key, { validityDays: e.target.value })} />}</Field>
              <Field label="Price (USD)" error={errors[`variants.${i}.price`]}>{(a) => <Input {...a} type="number" step="0.01" min={0} value={v.price} onChange={(e) => edit(v.key, { price: e.target.value })} />}</Field>
              <label className="flex h-11 cursor-pointer items-center gap-2 text-sm"><input type="radio" name="defaultVariant" checked={v.isDefault} onChange={() => edit(v.key, { isDefault: true })} className="size-4.5 accent-primary" />Default</label>
              <Button variant="ghost" size="icon" aria-label={`Remove option ${i + 1}`} disabled={variants.length === 1} onClick={() => setVariants((rows) => { const next = rows.filter((r) => r.key !== v.key); return v.isDefault ? next.map((r, n) => ({ ...r, isDefault: n === 0 })) : next; })}><Trash2 className="size-4" /></Button>
            </li>))}</ul>
        </Panel>
        <Panel title="Page details"><div className="grid grid-cols-1 gap-5">
          {([["features", "Highlights", p?.features], ["activationSteps", "Activation steps", p?.activationSteps], ["supportedDevices", "Supported devices", p?.supportedDevices]] as const).map(([key, label, value]) => <Field key={key} label={label} error={errors[key]} hint="One per line.">{(a) => <Textarea {...a} name={key} rows={4} defaultValue={value?.join("\n")} />}</Field>)}
        </div></Panel>
      </div>
      <div className="grid gap-5 xl:sticky xl:top-24">
        <Panel title="Publishing"><div className="grid grid-cols-1 gap-5">
          <Field label="Status" error={errors.status}>{(a) => <Select {...a} name="status" defaultValue={p?.status ?? "draft"}><option value="active">Active, on sale</option><option value="draft">Draft, hidden</option><option value="archived">Archived</option></Select>}</Field>
          <Field label="Category" error={errors.categoryId}>{(a) => <Select {...a} name="categoryId" defaultValue={p?.categoryId ?? categories[0]?.id}>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>}</Field>
          <div className="grid grid-cols-2 gap-3"><Field label="Stock" error={errors.stock} hint="Empty means unlimited.">{(a) => <Input {...a} name="stock" type="number" min={0} defaultValue={p?.stock ?? ""} />}</Field><Field label="Sort order" error={errors.sortOrder}>{(a) => <Input {...a} name="sortOrder" type="number" min={0} defaultValue={p?.sortOrder ?? 100} />}</Field></div>
          <Field label="Badge" error={errors.badge}>{(a) => <Input {...a} name="badge" defaultValue={p?.badge ?? ""} placeholder="Most popular" />}</Field>
          <Checkbox label="Feature on the homepage" name="isFeatured" defaultChecked={p?.isFeatured} />
          <Button type="submit" size="lg" loading={busy}>{p ? "Save product" : "Create product"}</Button>
        </div></Panel>
        <Panel title="Network"><div className="grid gap-5"><Field label="Provider" error={errors.networkProvider}>{(a) => <Input {...a} name="networkProvider" defaultValue={p?.networkProvider ?? ""} />}</Field><Field label="Generation" error={errors.networkType} hint="Enter 5G only when it is verified or demo data.">{(a) => <Input {...a} name="networkType" defaultValue={p?.networkType ?? ""} placeholder="4G LTE" />}</Field><Checkbox label="Hotspot included" name="hotspot" defaultChecked={p?.hotspot ?? true} /></div></Panel>
        <Panel title="Destinations">{errors.destinationCodes && <p role="alert" className="mb-2 text-sm text-danger">{errors.destinationCodes}</p>}<p className="mb-2 text-[13px] text-fg-3">The first one you choose is the main destination.</p><div className="grid grid-cols-2 gap-x-3">{destinations.map((d) => <Checkbox key={d.code} label={codes[0] === d.code ? `${d.name} (main)` : d.name} checked={codes.includes(d.code)} onChange={(e) => setCodes((c) => (e.target.checked ? [...c, d.code] : c.filter((x) => x !== d.code)))} />)}</div></Panel>
      </div>
    </form>
  );
}
