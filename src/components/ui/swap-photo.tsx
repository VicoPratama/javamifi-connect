"use client";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Media } from "./media";

/** A photo that changes in place. The old one stays visible until the new one has loaded. */
export function SwapPhoto({ src, alt, sizes, preload }: { src: string; alt: string; sizes: string; preload?: boolean }) {
  const [shown, setShown] = useState(src);
  return [...new Set([shown, src])].map((s) => (
    <Media key={s} src={s} alt={s === src ? alt : ""} fill sizes={sizes} preload={preload && s === shown} onLoad={() => { if (s === src) setShown(s); }} className={cn("object-cover", s !== shown && "opacity-0")} />
  ));
}
