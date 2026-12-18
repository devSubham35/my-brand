"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const links = [
  ["Overview", "/account"],
  ["Orders", "/account/orders"],
  ["Profile", "/account/profile"],
] as const;

export function AccountNavigation() {
  const pathname = usePathname();

  return (
    <nav
      className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-2xl border border-primary/10 bg-white p-1.5 shadow-sm lg:sticky lg:top-24 lg:w-full lg:flex-col lg:overflow-visible"
      aria-label="Customer account navigation"
    >
      {links.map(([label, href]) => {
        const active = href === "/account" ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "shrink-0 rounded-xl px-4 py-2.5 text-sm font-black transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:w-full",
              active
                ? "bg-primary text-white shadow-sm"
                : "text-primary/65 hover:bg-secondary/60 hover:text-primary",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
