import type { ReactNode } from "react";

/** Plain page heading: the content below is what people came for. */
export function PageHero({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="page pb-2 pt-10 lg:pt-14">
      <h1 className="max-w-3xl text-display-md font-bold lg:text-display-lg">{title}</h1>
      {text && <p className="mt-3 max-w-2xl text-lg leading-relaxed text-fg-2">{text}</p>}
      {children}
    </div>
  );
}
