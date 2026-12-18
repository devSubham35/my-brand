"use client";

import { Boxes, CreditCard, Gauge, PackageSearch, RotateCcw, Settings, ShoppingBag, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { AdminLogoutButton } from "@/components/admin/admin-logout-button";
import { BrandMark } from "@/components/brand/brand-mark";
import { cn } from "@/lib/utils";

const sections = [
  { label: "Workspace", items: [["Dashboard", "/admin/dashboard", Gauge]] },
  { label: "Commerce", items: [["Products", "/admin/products", PackageSearch], ["Orders", "/admin/orders", ShoppingBag]] },
  { label: "Operations", items: [["Inventory", "/admin/inventory", Boxes], ["Payments", "/admin/payments", CreditCard], ["Refunds", "/admin/refunds", RotateCcw]] },
  { label: "System", items: [["Settings", "/admin/settings", Settings]] },
] as const;

export function AppSidebar({ email, open, onClose }: { email: string; open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  return (
    <aside className={cn("fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-[#e9ede5] transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0", open ? "translate-x-0" : "-translate-x-full")}>
      <div className="flex h-18 items-center justify-between border-b border-border px-5">
        <Link href="/admin/dashboard" aria-label="BROS MAKHANA admin dashboard"><BrandMark className="h-9" /></Link>
        <button type="button" onClick={onClose} className="grid size-9 place-items-center rounded-lg hover:bg-white lg:hidden" aria-label="Close navigation"><X className="size-4" /></button>
      </div>
      <nav className="themed-scrollbar flex-1 overflow-y-auto px-3 py-4" aria-label="Admin navigation">
        {sections.map((section) => (
          <div key={section.label} className="mb-5">
            <p className="mb-1.5 px-3 text-[0.65rem] font-black uppercase tracking-[0.14em] text-primary/40">{section.label}</p>
            <div className="space-y-1">{section.items.map(([label, href, Icon]) => {
              const active = pathname === href || (href !== "/admin/dashboard" && pathname.startsWith(`${href}/`));
              return <Link key={href} href={href} onClick={onClose} aria-current={active ? "page" : undefined} className={cn("flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold transition", active ? "bg-white text-primary shadow-sm" : "text-primary/60 hover:bg-white/60 hover:text-primary")}><Icon className={cn("size-4", active && "text-accent")} />{label}</Link>;
            })}</div>
          </div>
        ))}
      </nav>
      <div className="border-t border-border p-3">
        <p className="truncate px-3 pb-2 text-xs text-primary/45">{email}</p>
        <AdminLogoutButton />
      </div>
    </aside>
  );
}
