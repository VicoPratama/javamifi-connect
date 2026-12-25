import Image, { type ImageProps } from "next/image";

/** next/image that skips the optimiser for locally uploaded files. */
export const Media = ({ src, alt, ...props }: Omit<ImageProps, "src"> & { src: string }) => (
  <Image src={src} alt={alt} unoptimized={src.startsWith("/api/")} {...props} />
);

export const Flag = ({ code, className = "h-4 w-auto rounded-[1px]" }: { code: string; className?: string }) => (
  // eslint-disable-next-line @next/next/no-img-element -- tiny local SVG, nothing to optimise
  <img src={`/flags/${code.toLowerCase()}.svg`} alt="" width={20} height={15} className={`outline-1 -outline-offset-1 outline-black/15 ${className}`} />
);
