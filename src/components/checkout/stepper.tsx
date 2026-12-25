import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = ["Cart", "Details and payment", "Confirmation"];
export function Stepper({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol aria-label="Checkout progress" className="mx-auto flex w-full max-w-2xl items-start">
      {STEPS.map((label, i) => {
        const n = i + 1, done = n < current;
        return (
          <li key={label} aria-current={n === current ? "step" : undefined} className="relative flex flex-1 flex-col items-center gap-2 text-center">
            {i > 0 && <span aria-hidden className={cn("absolute right-1/2 top-4 h-0.5 w-full -translate-y-1/2", n <= current ? "bg-primary" : "bg-line-strong")} />}
            <span className={cn("num relative z-10 grid size-8 place-items-center rounded-full border-2 text-sm font-bold", n <= current ? "border-primary bg-primary text-white" : "border-line-strong bg-canvas text-fg-3")}>{done ? <Check className="size-4" aria-label="Done" /> : n}</span>
            <span className={cn("text-[13px]", n === current ? "font-bold" : "text-fg-2")}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
