"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

type ProductImageProps = Omit<ImageProps, "src" | "alt" | "onError"> & {
  src: string;
  alt: string;
};

export function ProductImage({ src, alt, ...props }: ProductImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src?.trim() || failedSrc === src) {
    return (
      <Image
        {...props}
        src="/images/product-placeholder.svg"
        alt={alt ? `${alt} — image unavailable` : ""}
        unoptimized
      />
    );
  }

  return (
    <Image
      key={src}
      {...props}
      src={src}
      alt={alt}
      data-product-loading=""
      onLoad={(event) => {
        event.currentTarget.removeAttribute("data-product-loading");
        props.onLoad?.(event);
      }}
      onError={() => setFailedSrc(src)}
    />
  );
}
