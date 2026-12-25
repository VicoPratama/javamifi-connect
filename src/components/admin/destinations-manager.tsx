"use client";
import { MapPinOff, Pencil, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Empty } from "@/components/ui/empty";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";
import { Flag, Media } from "@/components/ui/media";
import { formatUsd, plural } from "@/lib/utils";
import { REGIONS, type Destination } from "@/types";
import { DeleteButton, ImageField, lines, PageHead, Table, Td, useSave } from "./parts";

function DestinationForm({ destination: d, onDone }: { destination: Destination | null; onDone: () => void }) {
  const { save, busy, errors } = useSave();
  const [image, setImage] = useState(d?.imageUrl ?? "/images/japan.webp");
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = { ...Object.fromEntries(f), cities: lines(String(f.get("cities"))), imageUrl: image, isFeatured: f.has("isFeatured"), isPopular: f.has("isPopular") };
    if (await save(d ? `/api/admin/destinations/${d.id}` : "/api/admin/destinations", { method: d ? "PATCH" : "POST", body }, d ? "Destination saved" : "Destination created")) onDone();
  };
  const input = (name: keyof Destination, label: string, extra: Record<string, unknown> = {}, hint?: string) => <Field label={label} error={errors[name]} hint={hint}>{(a) => <Input {...a} name={name} defaultValue={(d?.[name] as string | number | null) ?? ""} {...extra} />}</Field>;
  return (
    <form noValidate onSubmit={submit} className="grid gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        {input("name", "Country name")}
        <div className="grid grid-cols-2 gap-3">{input("code", "Country code", { maxLength: 2, className: "uppercase" }, "Two letters, e.g. JP.")}{input("isoNumeric", "ISO number", { maxLength: 3 }, "Highlights the map.")}</div>
        <Field label="Region" error={errors.region}>{(a) => <Select {...a} name="region" defaultValue={d?.region ?? "Asia"}>{REGIONS.map((r) => <option key={r}>{r}</option>)}</Select>}</Field>
        <Field label="Status" error={errors.status}>{(a) => <Select {...a} name="status" defaultValue={d?.status ?? "draft"}><option value="active">Active, visible</option><option value="draft">Draft, hidden</option></Select>}</Field>
        {input("capital", "Capital")}{input("currencyCode", "Currency code", { maxLength: 3 })}
        {input("latitude", "Map latitude", { type: "number", step: "any" })}{input("longitude", "Map longitude", { type: "number", step: "any" })}
        {input("networkProvider", "Network provider")}{input("networkType", "Network generation")}
      </div>
      {input("headline", "Headline")}
      <Field label="Description" error={errors.description}>{(a) => <Textarea {...a} name="description" rows={3} defaultValue={d?.description} />}</Field>
      <Field label="Cities" error={errors.cities} hint="One per line. Used by search.">{(a) => <Textarea {...a} name="cities" rows={4} defaultValue={d?.cities.join("\n")} />}</Field>
      <ImageField value={image} onChange={setImage} error={errors.imageUrl} />
      <div className="flex flex-wrap items-center gap-6"><Checkbox label="Featured on the homepage" name="isFeatured" defaultChecked={d?.isFeatured} /><Checkbox label="Popular" name="isPopular" defaultChecked={d?.isPopular} /><div className="w-28">{input("sortOrder", "Sort order", { type: "number", min: 0, defaultValue: d?.sortOrder ?? 100 })}</div></div>
      <div className="flex justify-end gap-3 border-t pt-5"><Button variant="soft" onClick={onDone}>Cancel</Button><Button type="submit" loading={busy}>{d ? "Save destination" : "Create destination"}</Button></div>
    </form>
  );
}

export function DestinationsManager({ destinations }: { destinations: Destination[] }) {
  const [editing, setEditing] = useState<Destination | null | undefined>();
  const [query, setQuery] = useState("");
  const rows = destinations.filter((d) => `${d.name} ${d.code} ${d.region}`.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <>
      <PageHead title="Destinations" text={plural(destinations.length, "destination")}><Button onClick={() => setEditing(null)}><Plus className="size-4" />New destination</Button></PageHead>
      <Input type="search" aria-label="Search destinations" placeholder="Search by name, code or region" value={query} onChange={(e) => setQuery(e.target.value)} className="mb-5 sm:max-w-sm" />
      {rows.length ? (
        <Table label="Destinations" minWidth="min-w-[820px]" head={["Destination", "Region", "Products", "From", "Homepage", "Status", <span key="a" className="sr-only">Actions</span>]}>
          {rows.map((d) => (
            <tr key={d.id} className="transition-colors hover:bg-surface-2">
              <Td><span className="flex items-center gap-3"><span className="relative h-11 w-14 shrink-0 overflow-hidden rounded-sm bg-surface-3"><Media src={d.imageUrl} alt="" fill sizes="84px" className="object-cover" /></span><span><span className="flex items-center gap-2 font-bold"><Flag code={d.code} />{d.name}</span><span className="text-[13px] text-fg-3">{d.networkProvider ?? "No network set"}</span></span></span></Td>
              <Td>{d.region}</Td><Td className="num">{d.productCount}</Td><Td className="num">{d.startingPrice === null ? "None" : formatUsd(d.startingPrice)}</Td>
              <Td><span className="flex gap-1.5">{d.isFeatured && <Badge>Featured</Badge>}{d.isPopular && <Badge tone="yellow">Popular</Badge>}</span></Td><Td><Badge tone={d.status === "active" ? "success" : "neutral"} className="capitalize">{d.status}</Badge></Td>
              <Td className="whitespace-nowrap text-right"><Button variant="ghost" size="icon-sm" aria-label={`Edit ${d.name}`} onClick={() => setEditing(d)}><Pencil className="size-4" /></Button><DeleteButton url={`/api/admin/destinations/${d.id}`} name={d.name} /></Td>
            </tr>
          ))}
        </Table>
      ) : <Empty icon={MapPinOff} title="No destinations found" text="Change the search, or create a destination." />}
      <Dialog open={editing !== undefined} onOpenChange={(o) => !o && setEditing(undefined)} title={editing ? `Edit ${editing.name}` : "New destination"} variant="sheet">{editing !== undefined && <DestinationForm key={editing?.id ?? "new"} destination={editing} onDone={() => setEditing(undefined)} />}</Dialog>
    </>
  );
}
