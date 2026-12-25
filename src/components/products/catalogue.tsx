"use client";
import { SearchX, SlidersHorizontal } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Empty } from "@/components/ui/empty";
import { Checkbox, Input, Select } from "@/components/ui/form";
import { formatIdr, plural } from "@/lib/utils";
import { DATA_BUCKETS, filterProducts, parseFilters, SORTS, VALIDITY_BUCKETS } from "@/lib/utils/filters";
import type { Category, Destination, Product } from "@/types";
import { ProductCard } from "./product-card";

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <fieldset className="border-t py-5 first:border-t-0 first:pt-0"><legend className="float-left mb-2 w-full text-sm font-bold">{title}</legend><div className="clear-both">{children}</div></fieldset>
);

export function Catalogue({ products, destinations, categories }: { products: Product[]; destinations: Pick<Destination, "code" | "name">[]; categories: Category[] }) {
  const params = useSearchParams();
  const [sheet, setSheet] = useState(false);
  const filters = useMemo(() => parseFilters(new URLSearchParams(params)), [params]);
  const [text, setText] = useState(filters.search);
  const deferred = useDeferredValue(text);
  const ceiling = useMemo(() => Math.ceil(Math.max(500_000, ...products.flatMap((p) => p.variants.map((v) => v.price))) / 100_000) * 100_000, [products]);
  const shown = useMemo(() => filterProducts(products, { ...filters, search: deferred }), [products, filters, deferred]);

  // Shallow URL updates keep filters shareable without a server round trip.
  const set = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(changes)) if (v) next.set(k, v); else next.delete(k);
    window.history.replaceState(null, "", next.size ? `?${next}` : window.location.pathname);
  };
  useEffect(() => {
    const timer = setTimeout(() => { if (text !== (new URLSearchParams(window.location.search).get("search") ?? "")) set({ search: text.trim() || null }); }, 300);
    return () => clearTimeout(timer);
  }, [text]);

  const toggle = (key: string, current: string[], value: string) => set({ [key]: (current.includes(value) ? current.filter((v) => v !== value) : [...current, value]).join(",") || null });
  const active = filters.categories.length + filters.data.length + filters.validity.length + Number(!!filters.destination) + Number(!!filters.maxPrice) + Number(filters.inStock) + Number(filters.fiveG);
  const reset = () => { setText(""); window.history.replaceState(null, "", window.location.pathname); };

  const panel = (
    <div>
      <Group title="Plan type">{categories.filter((c) => c.productCount > 0).map((c) => <Checkbox key={c.slug} label={c.name} checked={filters.categories.includes(c.slug)} onChange={() => toggle("category", filters.categories, c.slug)} />)}</Group>
      <Group title="Destination">
        <Select aria-label="Destination" value={filters.destination} onChange={(e) => set({ destination: e.target.value || null })}>
          <option value="">All destinations</option>{destinations.map((d) => <option key={d.code} value={d.code}>{d.name}</option>)}
        </Select>
      </Group>
      <Group title="Data">{Object.entries(DATA_BUCKETS).map(([k, label]) => <Checkbox key={k} label={label} checked={filters.data.includes(k)} onChange={() => toggle("data", filters.data, k)} />)}</Group>
      <Group title="Validity">{Object.entries(VALIDITY_BUCKETS).map(([k, label]) => <Checkbox key={k} label={label} checked={filters.validity.includes(k)} onChange={() => toggle("validity", filters.validity, k)} />)}</Group>
      <Group title="Maximum price">
        <div className="flex items-center gap-3">
          <input type="range" min={50_000} max={ceiling} step={50_000} aria-label="Maximum price" aria-valuetext={formatIdr(filters.maxPrice ?? ceiling)} value={filters.maxPrice ?? ceiling} onChange={(e) => set({ maxPrice: Number(e.target.value) >= ceiling ? null : e.target.value })} className="h-9 min-w-0 flex-1" />
          <span className="num w-24 text-right text-sm font-bold">{filters.maxPrice ? formatIdr(filters.maxPrice) : "Any"}</span>
        </div>
      </Group>
      <Group title="More">
        <Checkbox label="In stock only" checked={filters.inStock} onChange={() => set({ inStock: filters.inStock ? null : "true" })} />
        <Checkbox label="5G (demo label)" checked={filters.fiveG} onChange={() => set({ "5g": filters.fiveG ? null : "true" })} />
      </Group>
    </div>
  );

  return (
    <div className="page grid items-start gap-8 py-10 lg:grid-cols-[260px_minmax(0,1fr)] lg:py-14">
      <aside aria-label="Filters" className="hidden rounded-xl border bg-surface p-6 lg:block">
        {panel}
        {active > 0 && <Button variant="soft" className="mt-2 w-full" onClick={reset}>Clear filters</Button>}
      </aside>
      <div>
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <Input type="search" aria-label="Search plans" placeholder="Search plans, countries or networks" value={text} onChange={(e) => setText(e.target.value)} className="min-w-0 flex-1 basis-56" />
          <Button variant="outline" className="lg:hidden" onClick={() => setSheet(true)}><SlidersHorizontal className="size-4" />Filters{active > 0 && ` (${active})`}</Button>
          <Select aria-label="Sort by" value={filters.sort} onChange={(e) => set({ sort: e.target.value === "popular" ? null : e.target.value })} className="w-full sm:w-52">{Object.entries(SORTS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
        </div>
        <p role="status" className="mb-4 text-sm text-fg-2">{plural(shown.length, "plan")}</p>
        {shown.length ? <div className="grid gap-6 sm:grid-cols-2">{shown.map((p) => <ProductCard key={p.id} product={p} />)}</div> : (
          <Empty icon={SearchX} title="No plans match these filters" text="Remove a filter, or let the travel assistant suggest something close."><Button onClick={reset}>Clear filters</Button></Empty>
        )}
      </div>
      <Dialog open={sheet} onOpenChange={setSheet} title="Filters" variant="sheet" className="max-w-sm" footer={<><Button variant="soft" onClick={reset}>Clear</Button><Button onClick={() => setSheet(false)}>Show {plural(shown.length, "plan")}</Button></>}>{panel}</Dialog>
    </div>
  );
}
