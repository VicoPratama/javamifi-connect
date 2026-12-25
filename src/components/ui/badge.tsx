import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const badge = cva("inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold leading-none", {
  variants: {
    tone: {
      yellow: "bg-yellow text-navy", navy: "bg-navy/90 text-white", white: "bg-white text-navy",
      soft: "bg-primary-soft text-on-primary-soft", neutral: "bg-surface-2 text-fg-2",
      success: "bg-success-soft text-on-success-soft", warning: "bg-warning-soft text-on-warning-soft", danger: "bg-danger-soft text-on-danger-soft",
    },
  },
  defaultVariants: { tone: "soft" },
});
export type Tone = NonNullable<VariantProps<typeof badge>["tone"]>;
export const Badge = ({ tone, className, ...props }: ComponentProps<"span"> & { tone?: Tone }) => <span className={cn(badge({ tone }), className)} {...props} />;
