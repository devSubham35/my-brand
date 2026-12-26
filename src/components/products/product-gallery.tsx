"use client";

import { useState } from "react";

import { ProductImage } from "@/components/products/product-image";

type GalleryImage = { url: string; alt: string };

export function ProductGallery({ images, displayUrl, productName }: { displayUrl?: string; images: GalleryImage[]; productName: string }) {
  const [selectedIndex, setSelectedIndex] = useState(() => Math.max(0, images.findIndex(image => image.url === displayUrl)));
  const selected = images[selectedIndex] ?? images[0];
  if (!selected) return null;

  return (
    <div className="w-full max-w-[34rem]">
      <div className="relative aspect-square overflow-hidden rounded-[2.5rem] bg-secondary">
        <ProductImage
          src={selected.url}
          alt={selected.alt || `${productName} makhana`}
          fill
          preload={selected.url === (displayUrl ?? images[0].url)}
          fetchPriority="high"
          sizes="(max-width: 1024px) 100vw, 544px"
          className="object-contain p-4"
        />
      </div>
      {images.length > 1 && (
        <div className="mt-4 grid grid-cols-4 gap-3" aria-label={`${productName} image gallery`}>
          {images.map((image, index) => (
            <button
              key={`${image.url}-${index}`}
              type="button"
              aria-label={`View ${image.alt || `${productName} image ${index + 1}`}`}
              aria-pressed={selectedIndex === index}
              onClick={() => setSelectedIndex(index)}
              className="relative aspect-square overflow-hidden rounded-2xl border-2 bg-secondary transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              style={{ borderColor: selectedIndex === index ? "var(--primary)" : "transparent" }}
            >
              <ProductImage src={image.url} alt="" fill sizes="128px" className="object-contain p-1" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
