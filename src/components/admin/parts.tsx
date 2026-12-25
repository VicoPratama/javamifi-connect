"use client";
import { ImageUp, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type ComponentProps, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/form";
import { Media } from "@/components/ui/media";
import { api, messageOf, RequestError } from "@/lib/api-client";
import { cn } from "@/lib/utils";

export const PageHead = ({ title, text, children }: { title: string; text?: string; children?: ReactNode }) => (
  <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-h-lg font-bold">{title}</h1>{text && <p className="mt-1 text-fg-2">{text}</p>}</div>{children && <div className="flex flex-wrap items-center gap-3">{children}</div>}</div>
);
export const Panel = ({ title, action, className, children }: { title?: string; action?: ReactNode; className?: string; children: ReactNode }) => (
  <section aria-label={title} className={cn("rounded-xl border bg-surface p-5 sm:p-6", className)}>{title && <div className="mb-5 flex items-center justify-between gap-3"><h2 className="text-title font-bold">{title}</h2>{action}</div>}{children}</section>
);

/** Horizontally scrollable table inside a panel. */
export const Table = ({ head, children, label, minWidth = "min-w-[720px]" }: { head: ReactNode[]; children: ReactNode; label: string; minWidth?: string }) => (
  <div tabIndex={0} role="region" aria-label={label} className="relative overflow-x-auto rounded-xl border bg-surface">
    <table className={cn("w-full text-left text-sm", minWidth)}><thead><tr className="border-b bg-surface-2">{head.map((h, i) => <th key={i} scope="col" className="whitespace-nowrap px-4 py-3 text-[13px] font-semibold text-fg-2">{h}</th>)}</tr></thead><tbody className="divide-y divide-line">{children}</tbody></table>
  </div>
);
export const Td = ({ className, ...props }: ComponentProps<"td">) => <td className={cn("px-4 py-3 align-middle", className)} {...props} />;

/** Runs a CMS write, reports the outcome and refreshes server data. */
export function useSave() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = async <T,>(url: string, options: { method?: string; body?: unknown }, success: string | ((result: T) => string)): Promise<T | null> => {
    setBusy(true);
    setErrors({});
    try {
      const result = await api<T>(url, options);
      toast.success(typeof success === "string" ? success : success(result));
      router.refresh();
      return result;
    } catch (e) {
      if (e instanceof RequestError) setErrors(e.fields);
      const first = e instanceof RequestError ? Object.values(e.fields)[0] : undefined;
      toast.error(first ? `${messageOf(e)} ${first}` : messageOf(e));
      return null;
    } finally { setBusy(false); }
  };
  return { save, busy, errors, setErrors };
}

export function DeleteButton({ url, name, note, onDone }: { url: string; name: string; note?: string; onDone?: () => void }) {
  const [open, setOpen] = useState(false);
  const { save, busy } = useSave();
  return (
    <>
      <Button variant="ghost" size="icon-sm" aria-label={`Delete ${name}`} onClick={() => setOpen(true)}><Trash2 className="size-4" /></Button>
      <Dialog open={open} onOpenChange={setOpen} title={`Delete ${name}?`} description="This cannot be undone." footer={<><Button variant="soft" onClick={() => setOpen(false)}>Keep it</Button><Button variant="danger" loading={busy} onClick={async () => { if (await save(url, { method: "DELETE" }, `${name} deleted`)) { setOpen(false); onDone?.(); } }}>Delete</Button></>}>
        <p className="text-fg-2">{note ?? "It disappears from the store immediately."}</p>
      </Dialog>
    </>
  );
}

export function ImageField({ value, onChange, error }: { value: string; onChange: (url: string) => void; error?: string }) {
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [broken, setBroken] = useState<string | null>(null);
  const usable = /^(\/[^/]|https:\/\/images\.unsplash\.com\/|https:\/\/[\w-]+\.supabase\.co\/storage\/)/.test(value) && broken !== value;
  return (
    <div className="grid gap-3 sm:grid-cols-[140px_1fr]">
      <div className="relative h-24 overflow-hidden rounded-md border bg-surface-2">{usable && <Media src={value} alt="Preview" fill sizes="210px" className="object-cover" onError={() => setBroken(value)} />}</div>
      <div className="grid gap-2">
        <Field label="Image" error={error} hint="PNG, JPG, WebP or AVIF, up to 4 MB.">{(p) => <Input {...p} value={value} onChange={(e) => onChange(e.target.value)} placeholder="/images/japan.webp" />}</Field>
        <input ref={file} type="file" accept="image/png,image/jpeg,image/webp,image/avif" className="sr-only" tabIndex={-1} aria-label="Upload image file" onChange={async (e) => {
          const picked = e.target.files?.[0];
          if (!picked) return;
          setBusy(true);
          try { const form = new FormData(); form.set("file", picked); onChange((await api<{ url: string }>("/api/admin/uploads", { body: form })).url); toast.success("Image uploaded"); }
          catch (error) { toast.error(messageOf(error)); }
          finally { setBusy(false); e.target.value = ""; }
        }} />
        <Button variant="soft" size="sm" className="w-fit" loading={busy} onClick={() => file.current?.click()}><ImageUp className="size-4" />Upload image</Button>
      </div>
    </div>
  );
}
export const lines = (v: string) => v.split("\n").map((x) => x.trim()).filter(Boolean);
