import type { ImgHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type SmartImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "alt" | "width" | "height" | "loading"> & {
  src: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
  /** Default lazy. Set eager for LCP/hero. */
  priority?: boolean;
  sizes?: string;
  webpSrc?: string;
  avifSrc?: string;
};

/**
 * Explicit dimensions, eager + async decode (everything is preloaded after the hero paints). Optional AVIF/WebP via <picture>.
 */
const SmartImage = ({
  src,
  alt,
  width,
  height,
  className,
  priority = false,
  sizes,
  webpSrc,
  avifSrc,
  ...rest
}: SmartImageProps) => {
  const img = (
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      sizes={sizes}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      {...({ fetchpriority: priority ? "high" : "auto" } as Record<string, string>)}
      className={cn(className)}
      {...rest}
    />
  );

  if (!webpSrc && !avifSrc) return img;

  return (
    <picture>
      {avifSrc ? <source srcSet={avifSrc} type="image/avif" /> : null}
      {webpSrc ? <source srcSet={webpSrc} type="image/webp" /> : null}
      {img}
    </picture>
  );
};

export default SmartImage;
