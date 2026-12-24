import Link from "next/link";

import { BrandMark } from "@/components/brand/brand-mark";
import { OpenCartButton } from "@/components/cart/open-cart-button";

const footerLinkClass = "w-fit text-background/65 transition-colors hover:text-accent focus-visible:outline-none focus-visible:text-accent";

export function SiteFooter() {
  return (
    <footer role="contentinfo" data-scroll-group="footer" className="relative overflow-hidden bg-[#20251D] px-4 py-12 text-background sm:px-8 sm:py-14 lg:px-12">
      <div aria-hidden="true" className="absolute -bottom-48 -left-32 size-96 rounded-full border-[4rem] border-accent/[0.035]" />
      <div className="relative mx-auto grid max-w-7xl gap-10 border-b border-background/10 pb-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_0.6fr_0.6fr_0.8fr]">
        <div data-scroll-reveal="image">
          <BrandMark className="h-11" />
          <p className="mt-5 max-w-sm text-sm font-medium leading-7 text-background/55">Bold makhana for snack breaks with more personality. SNACK LIKE A BRO.</p>
        </div>
        <nav data-scroll-reveal="copy" className="grid content-start gap-3 text-sm font-semibold" aria-label="Footer shop links">
          <p className="mb-1 text-xs font-black uppercase tracking-[0.18em] text-accent">Shop</p>
          <Link href="/products" className={footerLinkClass}>All flavours</Link>
          <OpenCartButton className={footerLinkClass}>Your bag</OpenCartButton>
        </nav>
        <nav data-scroll-reveal="copy" className="grid content-start gap-3 text-sm font-semibold" aria-label="Footer brand links">
          <p className="mb-1 text-xs font-black uppercase tracking-[0.18em] text-accent">Brand</p>
          <Link href="/about" className={footerLinkClass}>About us</Link>
          <Link href="/contact" className={footerLinkClass}>Contact us</Link>
        </nav>
        <nav data-scroll-reveal="copy" className="grid content-start gap-3 text-sm font-semibold" aria-label="Footer policy links">
          <p className="mb-1 text-xs font-black uppercase tracking-[0.18em] text-accent">Policies</p>
          <Link href="/shipping-policy" className={footerLinkClass}>Shipping</Link>
          <Link href="/returns-refunds" className={footerLinkClass}>Returns & refunds</Link>
          <Link href="/privacy" className={footerLinkClass}>Privacy</Link>
          <Link href="/terms" className={footerLinkClass}>Terms</Link>
        </nav>
      </div>
      <div data-scroll-reveal="copy" className="relative mx-auto flex max-w-7xl flex-col gap-2 pt-6 text-[0.68rem] font-bold uppercase tracking-[0.12em] text-background/35 sm:flex-row sm:justify-between">
        <p>© {new Date().getFullYear()} BROS MAKHANA.</p>
        <p className="text-accent/65">SNACK LIKE A BRO.</p>
      </div>
    </footer>
  );
}
