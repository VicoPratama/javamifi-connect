import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

/** Native disclosure: works without JavaScript and is searchable in-page. */
export function Accordion({ items, className }: { items: { id: string; question: string; answer: string }[]; className?: string }) {
  return (
    <div className={cn("divide-y divide-line border-y", className)}>
      {items.map((item, i) => (
        <details key={item.id} open={i === 0} className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold text-fg [&::-webkit-details-marker]:hidden">
            {item.question}
            <Plus aria-hidden className="size-5 shrink-0 text-link transition-transform duration-200 group-open:rotate-45" />
          </summary>
          <p className="max-w-[65ch] pb-5 pr-9 text-fg-2">{item.answer}</p>
        </details>
      ))}
    </div>
  );
}
