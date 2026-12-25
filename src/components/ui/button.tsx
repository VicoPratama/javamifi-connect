import { cva, type VariantProps } from "class-variance-authority";
import { LoaderCircle } from "lucide-react";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition-[background-color,color,border-color,transform,box-shadow] duration-150 ease-out active:translate-y-px disabled:pointer-events-none disabled:opacity-55 aria-busy:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-sky text-navy hover:bg-[#3cc4f7]",
        yellow: "on-dark bg-yellow text-navy hover:bg-[#fff04d]",
        white: "bg-white text-navy hover:bg-ice focus-visible:outline-navy",
        navy: "bg-navy text-white hover:bg-deep dark:bg-surface-3 dark:hover:bg-line-strong",
        outline: "border border-line-strong bg-surface text-fg hover:border-primary hover:text-link",
        soft: "bg-surface-2 text-fg hover:bg-surface-3",
        ghost: "text-fg-2 hover:bg-surface-2 hover:text-fg",
        danger: "bg-danger text-white hover:brightness-90 dark:text-navy",
        link: "h-auto! px-0! text-link underline-offset-4 hover:underline",
      },
      size: { sm: "h-9 px-3.5 text-[13px]", md: "h-11 px-5 text-sm", lg: "h-13 px-7 text-[15px]", icon: "size-10", "icon-sm": "size-9" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps extends ComponentProps<"button">, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

export function Button({ className, variant, size, asChild, loading, children, type = "button", ...props }: ButtonProps) {
  if (asChild) return <Slot.Root className={cn(buttonVariants({ variant, size }), className)} {...props}>{children}</Slot.Root>;
  return (
    <button type={type} aria-busy={loading || undefined} className={cn(buttonVariants({ variant, size }), className)} {...props}>
      {loading && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}
