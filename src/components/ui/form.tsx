import { ChevronDown } from "lucide-react";
import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const control =
  "w-full rounded-md border border-line bg-field px-3 text-[15px] text-fg transition-colors placeholder:text-fg-3 hover:border-line-strong focus:border-primary focus:outline-none focus:ring-3 focus:ring-ring/20 disabled:opacity-60 aria-invalid:border-danger aria-invalid:focus:ring-danger/20";

export const Input = ({ className, ...props }: ComponentProps<"input">) => <input className={cn(control, "h-11", className)} {...props} />;
export const Textarea = ({ className, ...props }: ComponentProps<"textarea">) => <textarea className={cn(control, "min-h-24 py-2.5", className)} {...props} />;
export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <span className={cn("relative block", className)}>
      <select className={cn(control, "h-11 appearance-none pr-9")} {...props}>{children}</select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-fg-3" />
    </span>
  );
}

interface FieldProps {
  label: string;
  error?: string;
  hint?: string;
  className?: string;
  children: (props: { id: string; "aria-invalid"?: true; "aria-describedby"?: string }) => ReactNode;
}
/** Label, control, hint and error wired together for assistive technology. */
export function Field({ label, error, hint, className, children }: FieldProps) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-[13px] font-semibold text-fg">{label}</label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": note ? `${id}-note` : undefined })}
      {note && <p id={`${id}-note`} role={error ? "alert" : undefined} className={cn("text-[13px] leading-snug", error ? "text-danger" : "text-fg-3")}>{note}</p>}
    </div>
  );
}

export function Checkbox({ label, className, ...props }: Omit<ComponentProps<"input">, "type"> & { label: ReactNode }) {
  return (
    <label className={cn("flex min-h-9 cursor-pointer items-center gap-2.5 text-sm text-fg", className)}>
      <input type="checkbox" className="size-4.5 shrink-0 accent-primary" {...props} />
      <span>{label}</span>
    </label>
  );
}
