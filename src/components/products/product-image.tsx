"use client";

import { ImageOff } from "lucide-react";
import Image, { type ImageProps } from "next/image";
import { useState } from "react";

type ProductImageProps = Omit<ImageProps, "src" | "alt" | "onError"> & {
  src: string;
  alt: string;
};

export function ProductImage({ src, alt, ...props }: ProductImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (failedSrc === src) {
    return (
      <span
        role="img"
        aria-label={`${alt} unavailable`}
        className="absolute inset-0 grid place-items-center bg-secondary text-primary/45"
      >
        <span className="flex flex-col items-center gap-2 text-xs font-bold">
          <ImageOff className="size-7" aria-hidden="true" /> Image unavailable
        </span>
      </span>
    );
  }

  return <Image {...props} src={src} alt={alt} onError={() => setFailedSrc(src)} />;
}
