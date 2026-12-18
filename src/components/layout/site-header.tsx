"use client";

import Link from "next/link";
import { Menu, ShoppingBag, UserRound, X } from "lucide-react";
import { useState } from "react";

import { BrandMark } from "@/components/brand/brand-mark";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth/client";
import { useCartStore } from "@/stores/cart-store";

const navigation = [
  { label: "Shop", href: "/products" },
  { label: "Why makhana?", href: "/#benefits" },
  { label: "Our story", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { data: session } = authClient.useSession();
  const cartCount = useCartStore((state) =>
    state.items.reduce((count, item) => count + item.quantity, 0),
  );

  return (
    <header className="sticky top-0 z-40 border-b border-primary-foreground/10 bg-primary text-primary-foreground">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-12">
        <Link href="/" aria-label="BROS MAKHANA home">
          <BrandMark />
        </Link>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Main navigation">
          {navigation.map((item) => (
            <Link key={item.label} href={item.href} className="text-sm font-semibold text-primary-foreground/75 transition-colors hover:text-accent">
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground" aria-label={session?.user ? "Open your account" : "Customer sign in"} asChild>
            <Link href={session?.user ? "/account" : "/login"}><UserRound className="size-5" /></Link>
          </Button>
          <Button variant="ghost" size="icon" className="relative text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground" aria-label={`Shopping bag with ${cartCount} items`} asChild>
            <Link href="/cart">
              <ShoppingBag className="size-5" />
              {cartCount > 0 && (
                <span suppressHydrationWarning className="absolute -right-0.5 -top-0.5 grid size-5 place-items-center rounded-full bg-accent text-[0.65rem] font-black text-primary">
                  {cartCount > 9 ? "9+" : cartCount}
                </span>
              )}
            </Link>
          </Button>
          <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground md:hidden" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} aria-controls="mobile-navigation" onClick={() => setMenuOpen((open) => !open)}>
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </Button>
        </div>
      </div>

      {menuOpen && (
        <nav id="mobile-navigation" className="border-t border-primary-foreground/10 bg-primary px-5 pb-6 pt-2 md:hidden" aria-label="Mobile navigation">
          {navigation.map((item) => (
            <Link key={item.label} href={item.href} className="block border-b border-primary-foreground/10 py-4 text-lg font-bold text-primary-foreground/85 last:border-0" onClick={() => setMenuOpen(false)}>
              {item.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
