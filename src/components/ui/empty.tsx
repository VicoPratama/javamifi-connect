import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Empty({ icon: Icon, title, text, children, className }: { icon: LucideIcon; title: string; text: string; children?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-start border-y py-12", className)}>
      <Icon className="size-7 text-fg-3" aria-hidden />
      <h2 className="mt-4 text-h-md font-bold">{title}</h2>
      <p className="mt-1.5 max-w-sm text-fg-2">{text}</p>
      {children && <div className="mt-6 flex flex-wrap gap-3">{children}</div>}
    </div>
  );
}
