import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Flag } from "@/components/ui/media";
import { formatIdr } from "@/lib/utils";
import type { Destination } from "@/types";

/** Flag shortcuts under the search box, each with its lowest price. */
export function PopularDestinations({ destinations }: { destinations: Destination[] }) {
  const shown = destinations.filter((d) => d.startingPrice !== null).slice(0, 8);
  return (
    <nav aria-label="Popular destinations" className="mt-6 border-t pt-5">
      <ul className="-mx-5 flex gap-2 overflow-x-auto px-5 scrollbar-none sm:-mx-7 sm:px-7 lg:mx-0 lg:grid lg:grid-cols-9 lg:gap-1 lg:px-0">
        {shown.map((d) => (
          <li key={d.code} className="w-26 shrink-0 lg:w-auto">
            <Link href={`/destinations/${d.code.toLowerCase()}`} className="group flex flex-col items-center rounded-md px-1 py-2 text-center transition-colors hover:bg-surface-2">
              <Flag code={d.code} className="h-9 w-12 rounded-sm object-cover transition-transform duration-200 group-hover:-translate-y-0.5" />
              <span className="mt-2 w-full truncate text-[13px] font-semibold">{d.name}</span>
              <span className="num text-xs text-fg-2">from {formatIdr(d.startingPrice!)}</span>
            </Link>
          </li>
        ))}
        <li className="w-26 shrink-0 lg:w-auto">
          <Link href="/destinations" className="group flex flex-col items-center rounded-md px-1 py-2 text-center text-link transition-colors hover:bg-surface-2">
            <span className="grid h-9 w-12 place-items-center rounded-sm bg-primary-soft"><ArrowRight className="size-4.5 transition-transform group-hover:translate-x-0.5" aria-hidden /></span>
            <span className="mt-2 text-[13px] font-semibold">See all</span>
            <span className="text-xs">{destinations.length} places</span>
          </Link>
        </li>
      </ul>
    </nav>
  );
}
