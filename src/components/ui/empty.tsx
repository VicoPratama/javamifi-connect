import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Empty({ icon: Icon, title, text, children, className }: { icon: LucideIcon; title: string; text: string; children?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center rounded-xl border bg-surface px-6 py-14 text-center", className)}>
      <span className="grid size-14 place-items-center rounded-lg bg-primary-soft text-link"><Icon className="size-6" aria-hidden /></span>
      <h2 className="mt-5 text-h-sm font-bold">{title}</h2>
      <p className="mt-1.5 max-w-sm text-fg-2">{text}</p>
      {children && <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}
