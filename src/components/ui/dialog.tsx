"use client";
import { X } from "lucide-react";
import { Dialog as D } from "radix-ui";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  /** `sheet` slides in from the right and suits long forms and mobile menus. */
  variant?: "modal" | "sheet";
  className?: string;
}

export function Dialog({ open, onOpenChange, title, description, children, footer, variant = "modal", className }: Props) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 animate-fade bg-navy/55 backdrop-blur-[2px]" />
        <D.Content
          {...(description ? {} : { "aria-describedby": undefined })}
          className={cn(
            "fixed z-50 flex animate-fade flex-col bg-surface text-fg shadow-lift outline-none",
            variant === "modal"
              ? "left-1/2 top-1/2 max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl"
              : "inset-y-0 right-0 w-full max-w-2xl border-l",
            className,
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b px-5 py-4 sm:px-6">
            <div>
              <D.Title className="font-display text-title font-bold">{title}</D.Title>
              {description && <D.Description className="mt-0.5 text-sm text-fg-2">{description}</D.Description>}
            </div>
            <D.Close className="-mr-1.5 grid size-9 shrink-0 place-items-center rounded-md text-fg-3 hover:bg-surface-2 hover:text-fg" aria-label="Close"><X className="size-5" /></D.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
          {footer && <div className="flex justify-end gap-3 border-t px-5 py-4 sm:px-6">{footer}</div>}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
