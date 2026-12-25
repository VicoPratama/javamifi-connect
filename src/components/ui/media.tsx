import Image, { type ImageProps } from "next/image";

/** Asks Unsplash for a master large enough for wide and high-density screens. next/image scales it down per device. */
const master = (src: string) => (src.startsWith("https://images.unsplash.com/") ? src.replace(/([?&]w=)\d+/, "$12560") : src);

/**
 * next/image that skips the optimiser for locally uploaded files.
 * `sizes` must describe the drawn width of the whole photo: a 3:2 photo cropped into a tall box is
 * drawn 1.5 times as wide as the box is high, which is often wider than the box itself.
 */
export const Media = ({ src, alt, ...props }: Omit<ImageProps, "src"> & { src: string }) => (
  <Image src={master(src)} alt={alt} quality={85} unoptimized={src.startsWith("/api/")} {...props} />
);

export const Flag = ({ code, className = "h-4 w-auto rounded-[1px]" }: { code: string; className?: string }) => (
  // eslint-disable-next-line @next/next/no-img-element -- tiny local SVG, nothing to optimise
  <img src={`/flags/${code.toLowerCase()}.svg`} alt="" width={20} height={15} className={`outline-1 -outline-offset-1 outline-black/15 ${className}`} />
);
