import {
  Boxes, CreditCard, Gauge, PackageSearch, RotateCcw, Settings, ShoppingBag,
} from "lucide-react";
import Link from "next/link";

import { AdminLogoutButton } from "@/components/admin/admin-logout-button";
import { BrandMark } from "@/components/brand/brand-mark";

const navigation = [
  ["Dashboard", "/admin/dashboard", Gauge],
  ["Products", "/admin/products", PackageSearch],
  ["Orders", "/admin/orders", ShoppingBag],
  ["Inventory", "/admin/inventory", Boxes],
  ["Payments", "/admin/payments", CreditCard],
  ["Refunds", "/admin/refunds", RotateCcw],
  ["Settings", "/admin/settings", Settings],
] as const;

export function AdminShell({ email, children }: { email: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#eef0e7] lg:grid lg:grid-cols-[15rem_1fr]">
      <a href="#admin-main" className="fixed left-4 top-4 z-[100] -translate-y-24 rounded-full bg-accent px-4 py-2 font-bold text-primary shadow-lg transition-transform focus:translate-y-0">Skip to admin content</a>
      <aside className="bg-primary text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-5 lg:block">
          <Link href="/admin/dashboard" aria-label="BROS MAKHANA admin dashboard"><BrandMark className="h-10" /></Link>
          <span className="rounded-full bg-accent px-2.5 py-1 text-[0.6rem] font-black uppercase tracking-widest text-primary">Admin</span>
        </div>
        <nav className="flex gap-1 overflow-x-auto p-3 lg:flex-1 lg:flex-col lg:overflow-visible" aria-label="Admin navigation">
          {navigation.map(([label, href, Icon]) => (
            <Link key={href} href={href} className="flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-white/70 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
              <Icon className="size-4" />{label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-white/10 p-3">
          <p className="truncate px-3 pb-2 text-xs text-white/45">{email}</p>
          <AdminLogoutButton />
        </div>
      </aside>
      <main id="admin-main" tabIndex={-1} className="min-w-0 p-4 outline-none sm:p-6 lg:p-7">{children}</main>
    </div>
  );
}
