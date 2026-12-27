"use client";

import { ChevronRight, Headphones, LayoutGrid, Package, Star, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { NotificationDot, useAccountNotifications } from "./account-notifications";

const links = [
  ["Overview", "/account", LayoutGrid],
  ["Orders", "/account/orders", Package],
  ["Reviews", "/account/reviews", Star],
  ["Profile", "/account/profile", UserRound],
  ["Help", "/account/help", Headphones],
] as const;

export function AccountNavigation() {
  const pathname = usePathname();
  const query = useSearchParams();
  const seen = pathname === "/account/reviews" ? "reviews"
    : pathname === "/account/orders" && query.get("filter") !== "past" ? "orders" : undefined;
  const dots = useAccountNotifications(true, seen);

  return (
    <nav aria-label="Customer account navigation">
      {links.map(([label, href, Icon]) => {
        const active = href === "/account" ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            className="relative"
            href={href}
            aria-current={active ? "page" : undefined}
          >
            <Icon aria-hidden="true" /> {label}
            {((href === "/account/orders" && dots.orders) || (href === "/account/reviews" && dots.reviews)) && <NotificationDot />}
            <ChevronRight className="account-chevron" aria-hidden="true" />
          </Link>
        );
      })}
    </nav>
  );
}
