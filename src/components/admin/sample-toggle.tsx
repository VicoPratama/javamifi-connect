"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { Checkbox } from "@/components/ui/form";

export function SampleToggle({ count }: { count: number }) {
  const router = useRouter(), path = usePathname(), params = useSearchParams();
  const [pending, start] = useTransition();
  if (!count) return null;
  return <Checkbox label={`Include ${count} sample orders`} disabled={pending} checked={params.get("sample") !== "false"} onChange={(e) => { const q = new URLSearchParams(params); if (e.target.checked) q.delete("sample"); else q.set("sample", "false"); q.delete("page"); start(() => router.replace(`${path}?${q}`)); }} />;
}
