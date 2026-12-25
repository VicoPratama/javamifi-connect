"use client";
import { RadioGroup } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface Props<T extends string> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: ReactNode }[];
  className?: string;
}
/** Single-choice control with arrow-key support. */
export function Segmented<T extends string>({ label, value, onChange, options, className }: Props<T>) {
  return (
    <RadioGroup.Root aria-label={label} value={value} onValueChange={(v) => onChange(v as T)} orientation="horizontal" className={cn("inline-flex w-fit items-stretch divide-x divide-line-strong overflow-hidden rounded-md border border-line-strong bg-field", className)}>
      {options.map((o) => (
        <RadioGroup.Item key={o.value} value={o.value} className="inline-flex h-10 items-center gap-2 whitespace-nowrap px-3.5 text-sm font-semibold text-fg-2 transition-colors hover:bg-surface-2 hover:text-fg focus-visible:-outline-offset-2 data-[state=checked]:bg-navy data-[state=checked]:text-white dark:data-[state=checked]:bg-white dark:data-[state=checked]:text-navy">
          {o.label}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}
