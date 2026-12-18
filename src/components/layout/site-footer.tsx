import Link from "next/link";

import { BrandMark } from "@/components/brand/brand-mark";

export function SiteFooter() {
  return (
    <footer className="bg-[#20251D] px-5 py-10 text-background sm:px-8 lg:px-12">
      <div className="mx-auto grid max-w-7xl gap-8 border-b border-background/10 pb-8 md:grid-cols-[1fr_auto_auto_auto]">
        <div>
          <BrandMark />
          <p className="mt-5 max-w-sm text-sm leading-6 text-background/55">Bold makhana for snack breaks with more personality. SNACK LIKE A BRO.</p>
        </div>
        <nav className="grid gap-3 text-sm font-semibold" aria-label="Footer shop links">
          <p className="mb-1 text-xs font-black uppercase tracking-[0.18em] text-accent">Shop</p>
          <Link href="/products" className="text-background/65 hover:text-background">All flavours</Link>
          <Link href="/cart" className="text-background/65 hover:text-background">Your bag</Link>
        </nav>
        <nav className="grid gap-3 text-sm font-semibold" aria-label="Footer brand links">
          <p className="mb-1 text-xs font-black uppercase tracking-[0.18em] text-accent">Brand</p>
          <Link href="/about" className="text-background/65 hover:text-background">About us</Link>
          <Link href="/contact" className="text-background/65 hover:text-background">Contact us</Link>
        </nav>
        <nav className="grid gap-3 text-sm font-semibold" aria-label="Footer policy links">
          <p className="mb-1 text-xs font-black uppercase tracking-[0.18em] text-accent">Policies</p>
          <Link href="/shipping-policy" className="text-background/65 hover:text-background">Shipping</Link>
          <Link href="/returns-refunds" className="text-background/65 hover:text-background">Returns & refunds</Link>
          <Link href="/privacy" className="text-background/65 hover:text-background">Privacy</Link>
          <Link href="/terms" className="text-background/65 hover:text-background">Terms</Link>
        </nav>
      </div>
      <div className="mx-auto flex max-w-7xl flex-col gap-2 pt-6 text-xs text-background/40 sm:flex-row sm:justify-between">
        <p>© {new Date().getFullYear()} BROS MAKHANA.</p>
        <p>SNACK LIKE A BRO.</p>
      </div>
    </footer>
  );
}
