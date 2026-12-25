import Link from "next/link";
import { cn } from "@/lib/utils";

/** Signal-tower mark drawn from the design references. */
export function Logo({ href = "/", className, inverted }: { href?: string; className?: string; inverted?: boolean }) {
  return (
    <Link href={href} className={cn("flex shrink-0 items-center gap-2.5", className)}>
      <span className="grid size-9 place-items-center rounded-md bg-brand">
        <svg viewBox="0 0 24 24" className="size-5.5" fill="none" stroke="#FFE600" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M12 11.5 8.5 21M12 11.5 15.5 21M9.8 17.5h4.4M16 6.2a4.6 4.6 0 0 1 0 6M8 6.2a4.6 4.6 0 0 0 0 6M18.8 3.6a8.6 8.6 0 0 1 0 11.2M5.2 3.6a8.6 8.6 0 0 0 0 11.2" />
          <circle cx="12" cy="9.2" r="1.7" fill="#FFE600" stroke="none" />
        </svg>
      </span>
      <span className={cn("font-display text-title font-extrabold tracking-tight", inverted ? "text-white" : "text-fg")}>JavaMifi</span>
    </Link>
  );
}
