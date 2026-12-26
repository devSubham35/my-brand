import Image from "next/image";

import brandLogo from "../../../public/brand-assets/Makhana Bros’ Snack Logo.png";
import { cn } from "@/lib/utils";

type BrandMarkProps = {
  className?: string;
  compact?: boolean;
  sizes?: string;
};

export function BrandMark({ className, compact = false, sizes = compact ? "44px" : "80px" }: BrandMarkProps) {
  return (
    <Image
      src={brandLogo}
      alt="BROS MAKHANA — SNACK LIKE A BRO."
      sizes={sizes}
      className={cn(compact ? "size-10 shrink-0 object-contain" : "h-12 w-auto object-contain", className)}
      loading="eager"
    />
  );
}
