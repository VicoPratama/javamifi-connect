"use client";
import { Pencil, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/form";
import type { Category } from "@/types";
import { DeleteButton, PageHead, Table, Td, useSave } from "./parts";

export function CategoriesManager({ categories }: { categories: Category[] }) {
  const [editing, setEditing] = useState<Category | null | undefined>();
  const { save, busy, errors, setErrors } = useSave();
  const open = (c: Category | null | undefined) => { setErrors({}); setEditing(c); };
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (await save(editing ? `/api/admin/categories/${editing.id}` : "/api/admin/categories", { method: editing ? "PATCH" : "POST", body: { ...Object.fromEntries(f), isPhysical: f.has("isPhysical"), isActive: f.has("isActive") } }, "Category saved")) open(undefined);
  };
  return (
    <>
      <PageHead title="Categories" text="Plan types used for filters, navigation and reports."><Button onClick={() => open(null)}><Plus className="size-4" />New category</Button></PageHead>
      <Table label="Categories" head={["Name", "Slug", "Delivery", "Products", "Status", <span key="a" className="sr-only">Actions</span>]}>
        {categories.map((c) => (
          <tr key={c.id}><Td><span className="block font-bold">{c.name}</span><span className="text-fg-3">{c.description}</span></Td><Td className="num">{c.slug}</Td><Td>{c.isPhysical ? "Physical" : "Digital"}</Td><Td className="num">{c.productCount}</Td><Td><Badge tone={c.isActive ? "success" : "neutral"}>{c.isActive ? "Active" : "Hidden"}</Badge></Td>
            <Td className="whitespace-nowrap text-right"><Button variant="ghost" size="icon-sm" aria-label={`Edit ${c.name}`} onClick={() => open(c)}><Pencil className="size-4" /></Button><DeleteButton url={`/api/admin/categories/${c.id}`} name={c.name} note="A category that still has products cannot be deleted." /></Td></tr>
        ))}
      </Table>
      <Dialog open={editing !== undefined} onOpenChange={(o) => !o && open(undefined)} title={editing ? "Edit category" : "New category"}>
        <form key={editing?.id ?? "new"} noValidate onSubmit={submit} className="grid gap-5">
          <Field label="Name" error={errors.name}>{(a) => <Input {...a} name="name" defaultValue={editing?.name} />}</Field>
          <Field label="Slug" error={errors.slug} hint="Lowercase letters, numbers and hyphens.">{(a) => <Input {...a} name="slug" defaultValue={editing?.slug} />}</Field>
          <Field label="Description" error={errors.description}>{(a) => <Textarea {...a} name="description" defaultValue={editing?.description} />}</Field>
          <Field label="Sort order" error={errors.sortOrder}>{(a) => <Input {...a} name="sortOrder" type="number" min={0} defaultValue={editing?.sortOrder ?? 10} />}</Field>
          <div className="flex gap-6"><Checkbox label="Physical item" name="isPhysical" defaultChecked={editing?.isPhysical} /><Checkbox label="Active" name="isActive" defaultChecked={editing?.isActive ?? true} /></div>
          <Button type="submit" loading={busy}>Save category</Button>
        </form>
      </Dialog>
    </>
  );
}
