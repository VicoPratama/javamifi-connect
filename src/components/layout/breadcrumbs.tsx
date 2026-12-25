import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function Breadcrumbs({ items, className }: { items: { label: string; href?: string }[]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className="flex flex-wrap items-center gap-1.5 text-[13px]">
        {items.map((item, i) => (
          <li key={item.label} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight className="size-3.5 opacity-60" aria-hidden />}
            {item.href ? <Link href={item.href} className="opacity-85 underline-offset-4 hover:underline">{item.label}</Link> : <span aria-current="page" className={cn("font-semibold")}>{item.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
