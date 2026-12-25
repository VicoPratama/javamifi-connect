"use client";
import { PackageSearch, Pencil } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { Input, Select } from "@/components/ui/form";
import { Media } from "@/components/ui/media";
import { formatUsd, plural } from "@/lib/utils";
import { destinationLabel, fromPrice } from "@/lib/utils/product";
import type { Category, Product } from "@/types";
import { DeleteButton, Table, Td } from "./parts";

export function ProductsTable({ products, categories }: { products: Product[]; categories: Category[] }) {
  const [query, setQuery] = useState(""), [category, setCategory] = useState(""), [status, setStatus] = useState("");
  const q = query.trim().toLowerCase();
  const rows = products.filter((p) => (!category || p.categorySlug === category) && (!status || p.status === status) && (!q || `${p.name} ${p.slug} ${p.destinations.map((d) => d.name).join(" ")}`.toLowerCase().includes(q)));
  return (
    <>
      <div className="mb-5 flex flex-wrap gap-3">
        <Input type="search" aria-label="Search products" placeholder="Search by name or destination" value={query} onChange={(e) => setQuery(e.target.value)} className="min-w-56 flex-1" />
        <Select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)} className="w-full sm:w-44"><option value="">All categories</option>{categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}</Select>
        <Select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="w-full sm:w-40"><option value="">All statuses</option><option value="active">Active</option><option value="draft">Draft</option><option value="archived">Archived</option></Select>
      </div>
      {rows.length ? (
        <Table label="Products" minWidth="min-w-[860px]" head={["Product", "Category", "Destinations", "From", "Options", "Stock", "Status", <span key="a" className="sr-only">Actions</span>]}>
          {rows.map((p) => (
            <tr key={p.id} className="transition-colors hover:bg-surface-2">
              <Td><span className="flex items-center gap-3"><span className="relative h-11 w-14 shrink-0 overflow-hidden rounded-sm bg-surface-3"><Media src={p.imageUrl} alt="" fill sizes="84px" className="object-cover" /></span><span><Link href={`/admin/products/${p.id}`} className="block font-bold hover:text-link hover:underline">{p.name}</Link><span className="flex gap-1.5 text-[13px] text-fg-3">{p.isFeatured && "Featured"}{p.isFeatured && p.isDemo && ", "}{p.isDemo && "demo data"}</span></span></span></Td>
              <Td>{p.categoryName}</Td><Td>{destinationLabel(p)}</Td><Td className="num">{p.variants.length ? formatUsd(fromPrice(p)) : "No price"}</Td><Td>{plural(p.variants.length, "option")}</Td>
              <Td className={p.stock === 0 ? "font-bold text-danger" : ""}>{p.stock ?? "Unlimited"}</Td><Td><Badge tone={p.status === "active" ? "success" : "neutral"} className="capitalize">{p.status}</Badge></Td>
              <Td className="whitespace-nowrap text-right"><Button asChild variant="ghost" size="icon-sm"><Link href={`/admin/products/${p.id}`} aria-label={`Edit ${p.name}`}><Pencil className="size-4" /></Link></Button><DeleteButton url={`/api/admin/products/${p.id}`} name={p.name} note="It leaves the store immediately. Past orders keep their own copy of the item." /></Td>
            </tr>
          ))}
        </Table>
      ) : <Empty icon={PackageSearch} title="No products found" text="Change the filters, or create a product." />}
    </>
  );
}
