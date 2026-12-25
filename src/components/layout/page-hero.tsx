import type { ReactNode } from "react";
import { Media } from "@/components/ui/media";
import { cn } from "@/lib/utils";

interface Props { title: string; text?: string; image?: string; imagePosition?: string; children?: ReactNode; className?: string }

/** Cyan page banner with an optional photo that fades into the brand colour. */
export function PageHero({ title, text, image, imagePosition = "object-center", children, className }: Props) {
  return (
    <section className="relative isolate bg-sky text-navy">
      {image && (
        <>
          <div className="absolute inset-y-0 right-0 -z-10 w-full overflow-hidden md:w-3/5">
            <Media src={image} alt="" fill preload sizes="(min-width:768px) 65vw, 100vw" className={cn("object-cover max-md:opacity-30", imagePosition)} />
          </div>
          {/* Slightly wider than the photo, or a thin line shows at its edge on some screen widths. */}
          <div className="absolute inset-y-0 right-0 -z-10 w-full bg-linear-to-r from-sky via-sky/45 to-transparent md:w-[calc(60%+2px)]" />
        </>
      )}
      <div className={cn("page py-12 lg:py-16", className)}>
        <h1 className="max-w-2xl text-display-md font-extrabold lg:text-display-lg">{title}</h1>
        {text && <p className="mt-3 max-w-xl text-base lg:text-lg">{text}</p>}
        {children}
      </div>
    </section>
  );
}
