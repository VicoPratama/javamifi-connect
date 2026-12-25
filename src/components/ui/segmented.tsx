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
/** Single-choice pill control with arrow-key support. */
export function Segmented<T extends string>({ label, value, onChange, options, className }: Props<T>) {
  return (
    <RadioGroup.Root aria-label={label} value={value} onValueChange={(v) => onChange(v as T)} orientation="horizontal" className={cn("inline-flex w-fit items-center gap-1 rounded-full bg-surface-2 p-1", className)}>
      {options.map((o) => (
        <RadioGroup.Item key={o.value} value={o.value} className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[13px] sm:px-3.5 font-semibold text-fg-2 transition-colors hover:text-fg data-[state=checked]:bg-primary data-[state=checked]:text-white">
          {o.label}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}
