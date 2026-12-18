"use client";

import { ArrowRight, ArrowUpRight, ChevronDown, LogIn, Menu, ShoppingBag, UserPlus, UserRound, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { BrandMark } from "@/components/brand/brand-mark";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { isStorefrontNavigationActive, storefrontNavigationItems } from "@/config/storefront-navigation";
import { authClient } from "@/lib/auth/client";
import { cn } from "@/lib/utils";
import { useCartStore } from "@/stores/cart-store";

type ShopProductLink = { id: string; label: string; href: string };

const desktopNavLinkClass =
  "relative rounded-full px-3 py-2.5 text-[0.82rem] font-bold whitespace-nowrap text-white/72 transition-colors after:absolute after:inset-x-3 after:-bottom-0.5 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-accent after:transition-transform hover:text-white hover:after:scale-x-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent aria-[current=page]:text-accent aria-[current=page]:after:scale-x-100 xl:px-4 xl:text-sm xl:after:inset-x-4";
const mobileNavLinkClass =
  "group flex min-h-15 w-full items-center justify-between py-4 text-left font-display text-[1.75rem] leading-[1.05] uppercase tracking-[-0.04em] text-white transition-colors hover:text-accent focus-visible:outline-none focus-visible:text-accent aria-[current=page]:text-accent sm:text-3xl";

export function SiteHeader({ shopProducts }: { shopProducts: ShopProductLink[] }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileShopOpen, setMobileShopOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeHash, setActiveHash] = useState("");
  const pathname = usePathname();
  const { data: session } = authClient.useSession();
  const cartCount = useCartStore((state) => state.items.reduce((count, item) => count + item.quantity, 0));

  useEffect(() => {
    const updateScrollState = () => setScrolled(window.scrollY > 12);
    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
    return () => window.removeEventListener("scroll", updateScrollState);
  }, []);

  useEffect(() => {
    const updateHash = () => setActiveHash(window.location.hash);
    updateHash();
    window.addEventListener("hashchange", updateHash);
    return () => window.removeEventListener("hashchange", updateHash);
  }, [pathname]);

  const closeMobileMenu = () => setMenuOpen(false);
  const updateMobileMenu = (open: boolean) => {
    setMenuOpen(open);
    if (!open) setMobileShopOpen(false);
  };

  return (
    <header className={cn("sticky top-0 z-40 border-b text-primary-foreground backdrop-blur-xl transition-[background-color,border-color,box-shadow] duration-300", scrolled ? "border-white/12 bg-primary/98 shadow-[0_10px_35px_rgba(8,28,18,0.2)]" : "border-white/8 bg-primary/95 shadow-[0_5px_20px_rgba(8,28,18,0.1)]")}>
      <div className="mx-auto grid h-[4.75rem] max-w-7xl grid-cols-[1fr_auto] items-center gap-3 px-4 sm:px-8 lg:h-20 lg:grid-cols-[minmax(10rem,1fr)_auto_minmax(10rem,1fr)] lg:gap-2 lg:px-6 xl:grid-cols-[minmax(11rem,1fr)_auto_minmax(11rem,1fr)] xl:gap-4 xl:px-12">
        <Link href="/" aria-label="BROS MAKHANA home" className="w-fit rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4 focus-visible:ring-offset-primary">
          <BrandMark className="h-10 sm:h-11 lg:h-11 xl:h-12" />
        </Link>

        <nav className="hidden items-center justify-center lg:flex" aria-label="Main navigation">
          {storefrontNavigationItems.map((item) => {
            const active = isStorefrontNavigationActive(item, pathname, activeHash);
            if (item.hasShopMenu) {
              return (
                <DropdownMenu key={item.id}>
                  <DropdownMenuTrigger asChild>
                    <button type="button" aria-current={active ? "page" : undefined} className={cn(desktopNavLinkClass, "group inline-flex items-center gap-1.5")}>
                      {item.label}<ChevronDown className="size-3.5 transition-transform group-data-[state=open]:rotate-180" aria-hidden="true" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="center" className="w-64">
                    <DropdownMenuLabel>Shop BROS MAKHANA</DropdownMenuLabel>
                    <DropdownMenuItem asChild>
                      <Link href={item.href}>All Flavours <ArrowRight className="size-4 text-primary/35" /></Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    {shopProducts.map((product) => (
                      <DropdownMenuItem key={product.id} asChild>
                        <Link href={product.href} aria-current={pathname === product.href ? "page" : undefined} className="aria-[current=page]:bg-secondary">
                          {product.label}<ArrowUpRight className="size-4 text-primary/35" />
                        </Link>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              );
            }
            return (
              <Link key={item.id} href={item.href} aria-current={active ? "page" : undefined} className={desktopNavLinkClass}>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center justify-end gap-1 sm:gap-1.5">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="hidden size-11 text-primary-foreground hover:bg-white/10 hover:text-white lg:inline-flex lg:size-10 xl:size-11" aria-label={session?.user ? "Open account menu" : "Open sign-in menu"}>
                <UserRound className="size-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>{session?.user ? "Your account" : "Customer account"}</DropdownMenuLabel>
              {session?.user ? (
                <DropdownMenuItem asChild><Link href="/account">My Account <ArrowRight className="size-4 text-primary/35" /></Link></DropdownMenuItem>
              ) : (
                <>
                  <DropdownMenuItem asChild><Link href="/login"><LogIn className="size-4 text-primary/55" />Login</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link href="/signup"><UserPlus className="size-4 text-primary/55" />Sign Up</Link></DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          <Button variant="ghost" size="icon" className="relative size-11 text-primary-foreground hover:bg-white/10 hover:text-white lg:size-10 xl:size-11" aria-label={`Shopping bag with ${cartCount} ${cartCount === 1 ? "item" : "items"}`} asChild>
            <Link href="/cart">
              <ShoppingBag className="size-5" />
              {cartCount > 0 && <span suppressHydrationWarning className="absolute right-0.5 top-0.5 grid min-w-5 place-items-center rounded-full border-2 border-primary bg-accent px-1 text-[0.62rem] font-black leading-4 text-primary">{cartCount > 9 ? "9+" : cartCount}</span>}
            </Link>
          </Button>

          <Dialog open={menuOpen} onOpenChange={updateMobileMenu}>
            <DialogTrigger asChild>
              <Button variant="ghost" size="icon" className="size-11 text-primary-foreground hover:bg-white/10 hover:text-white lg:hidden" aria-label="Open navigation menu" aria-expanded={menuOpen} aria-controls="mobile-navigation">
                <Menu className="size-5" />
              </Button>
            </DialogTrigger>
            <DialogContent id="mobile-navigation" showCloseButton={false} aria-describedby={undefined} className="inset-y-0 right-0 left-auto top-0 h-dvh w-[min(92vw,25rem)] max-w-none translate-x-0 translate-y-0 gap-0 rounded-none border-y-0 border-r-0 border-l border-white/10 bg-primary p-0 text-primary-foreground shadow-[-24px_0_80px_rgba(10,31,21,0.35)] duration-300 data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right">
              <DialogTitle className="sr-only">BROS MAKHANA navigation</DialogTitle>
              <div className="flex h-full flex-col">
                <div className="flex h-[4.75rem] items-center justify-between border-b border-white/10 px-5">
                  <BrandMark className="h-10" />
                  <DialogClose className="grid size-11 place-items-center rounded-full border border-white/15 text-white transition hover:border-accent hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" aria-label="Close navigation menu"><X className="size-5" /></DialogClose>
                </div>

                <nav className="themed-scrollbar flex-1 overflow-y-auto px-5 py-7" aria-label="Mobile navigation">
                  <p className="mb-4 text-[0.65rem] font-black uppercase tracking-[0.22em] text-accent">Explore BROS</p>
                  <div className="border-y border-white/10">
                    {storefrontNavigationItems.map((item, index) => {
                      const active = isStorefrontNavigationActive(item, pathname, activeHash);
                      if (item.hasShopMenu) {
                        return (
                          <div key={item.id} className={cn(index > 0 && "border-t border-white/10")}>
                            <button type="button" className={cn(mobileNavLinkClass, active && "text-accent")} aria-current={active ? "page" : undefined} aria-expanded={mobileShopOpen} aria-controls="mobile-shop-links" onClick={() => setMobileShopOpen((open) => !open)}>
                              {item.label}<ChevronDown className={cn("size-5 shrink-0 text-white/40 transition-transform", mobileShopOpen && "rotate-180 text-accent")} />
                            </button>
                            {mobileShopOpen && (
                              <div id="mobile-shop-links" className="mb-3 grid rounded-2xl border border-white/10 bg-white/[0.055] p-1.5">
                                <Link href={item.href} aria-current={pathname === item.href ? "page" : undefined} onClick={closeMobileMenu} className="flex min-h-11 items-center justify-between rounded-xl px-3 py-2 text-sm font-bold text-white/75 hover:bg-white/8 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent aria-[current=page]:bg-white/10 aria-[current=page]:text-accent">All Flavours <ArrowRight className="size-4" /></Link>
                                {shopProducts.map((product) => <Link key={product.id} href={product.href} aria-current={pathname === product.href ? "page" : undefined} onClick={closeMobileMenu} className="flex min-h-11 items-center justify-between rounded-xl px-3 py-2 text-sm font-bold text-white/75 hover:bg-white/8 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent aria-[current=page]:bg-white/10 aria-[current=page]:text-accent">{product.label}<ArrowUpRight className="size-4 text-white/30" /></Link>)}
                              </div>
                            )}
                          </div>
                        );
                      }
                      return (
                        <Link key={item.id} href={item.href} aria-current={active ? "page" : undefined} onClick={closeMobileMenu} className={cn(mobileNavLinkClass, index > 0 && "border-t border-white/10")}>
                          {item.label}<ArrowUpRight className="size-5 shrink-0 text-white/35 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent" />
                        </Link>
                      );
                    })}
                  </div>
                </nav>

                <div className="border-t border-white/10 p-5">
                  {session?.user ? (
                    <Link href="/account" onClick={closeMobileMenu} className="flex h-12 items-center justify-center gap-2 rounded-full bg-accent font-bold text-primary transition hover:bg-secondary"><UserRound className="size-4" />My Account</Link>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <Link href="/login" onClick={closeMobileMenu} className="flex h-12 items-center justify-center gap-2 rounded-full bg-accent font-bold text-primary transition hover:bg-secondary"><LogIn className="size-4" />Login</Link>
                      <Link href="/signup" onClick={closeMobileMenu} className="flex h-12 items-center justify-center gap-2 rounded-full border border-white/20 font-bold text-white transition hover:border-accent hover:text-accent"><UserPlus className="size-4" />Sign Up</Link>
                    </div>
                  )}
                  <p className="mt-4 text-center text-[0.65rem] font-black uppercase tracking-[0.18em] text-white/35">Snack like a bro.</p>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </header>
  );
}
