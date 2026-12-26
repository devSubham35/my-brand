"use client";

import { ChevronRight, Headphones, LayoutGrid, Package, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  ["Overview", "/account", LayoutGrid],
  ["Orders", "/account/orders", Package],
  ["Profile", "/account/profile", UserRound],
  ["Help", "/account/help", Headphones],
] as const;

export function AccountNavigation() {
  const pathname = usePathname();

  return (
    <nav aria-label="Customer account navigation">
      {links.map(([label, href, Icon]) => {
        const active = href === "/account" ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
          >
            <Icon aria-hidden="true" /> {label}
            <ChevronRight className="account-chevron" aria-hidden="true" />
          </Link>
        );
      })}
    </nav>
  );
}
