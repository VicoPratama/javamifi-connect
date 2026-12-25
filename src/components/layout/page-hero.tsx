import type { ReactNode } from "react";
import { Media } from "@/components/ui/media";
import { cn } from "@/lib/utils";

interface Props { title: string; text?: string; image?: string; imagePosition?: string; children?: ReactNode; className?: string }

/** Blue page banner with an optional photo that fades into the brand colour. */
export function PageHero({ title, text, image, imagePosition = "object-center", children, className }: Props) {
  return (
    <section className="relative isolate bg-deep text-white">
      {image && (
        <div className="absolute inset-y-0 right-0 -z-10 w-full overflow-hidden md:w-3/5">
          <Media src={image} alt="" fill preload sizes="(min-width:768px) 60vw, 100vw" className={cn("object-cover opacity-45 md:opacity-90", imagePosition)} />
          <div className="absolute inset-0 bg-linear-to-r from-deep via-deep/60 to-deep/5" />
        </div>
      )}
      <div className={cn("page py-12 lg:py-16", className)}>
        <h1 className="max-w-2xl text-display-md font-bold lg:text-display-lg">{title}</h1>
        {text && <p className="mt-3 max-w-xl text-base text-ice lg:text-lg">{text}</p>}
        {children}
      </div>
    </section>
  );
}
