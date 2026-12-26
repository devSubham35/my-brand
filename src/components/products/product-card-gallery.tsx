"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { ProductImage } from "@/components/products/product-image";
import { cn } from "@/lib/utils";

type GalleryImage = { url: string; alt: string };

type ProductCardGalleryProps = {
  displayUrl?: string;
  images: GalleryImage[];
  productName: string;
  productHref: string;
  priority?: boolean;
};

export function ProductCardGallery({ images, displayUrl, productName, productHref, priority = false }: ProductCardGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(() => Math.max(0, images.findIndex(image => image.url === displayUrl)));
  const safeImages = images.length > 0
    ? images
    : [{ url: "", alt: `${productName} product image` }];
  const currentIndex = Math.min(activeIndex, safeImages.length - 1);
  const currentImage = safeImages[currentIndex];
  const hasMultipleImages = safeImages.length > 1;

  const move = (direction: -1 | 1) => {
    setActiveIndex((index) => (index + direction + safeImages.length) % safeImages.length);
  };

  return (
    <div data-product-card-gallery className="relative aspect-square overflow-hidden bg-secondary">
      <Link data-gallery-link href={productHref} className="absolute inset-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-accent">
        <ProductImage
          key={currentImage.url}
          src={currentImage.url}
          alt={currentImage.alt || `${productName} product image`}
          fill
          loading={priority && currentImage.url === (displayUrl ?? safeImages[0].url) ? "eager" : "lazy"}
          sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, (max-width: 1279px) 33vw, 25vw"
          className="object-contain p-3 transition-transform duration-500 ease-out group-hover:scale-[1.035] sm:p-4"
        />
      </Link>

      {hasMultipleImages && (
        <>
          <button
            type="button"
            onClick={() => move(-1)}
            className="absolute left-2.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full border border-primary/10 bg-background/90 text-primary shadow-sm backdrop-blur transition hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            aria-label={`Show previous image of ${productName}`}
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => move(1)}
            className="absolute right-2.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full border border-primary/10 bg-background/90 text-primary shadow-sm backdrop-blur transition hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            aria-label={`Show next image of ${productName}`}
          >
            <ChevronRight className="size-4" />
          </button>
          <div className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 gap-1 rounded-full bg-primary/65 px-2 py-1.5 backdrop-blur" aria-label={`Image ${currentIndex + 1} of ${safeImages.length}`}>
            {safeImages.map((image, index) => (
              <button
                key={`${image.url}-${index}`}
                type="button"
                onClick={() => setActiveIndex(index)}
                className={cn("size-1.5 rounded-full transition-all", index === currentIndex ? "w-4 bg-accent" : "bg-white/65 hover:bg-white")}
                aria-label={`Show image ${index + 1} of ${productName}`}
                aria-current={index === currentIndex ? "true" : undefined}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
