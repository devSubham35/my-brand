"use client";

import { Boxes, ClipboardList, ContactRound, CreditCard, Gauge, PackageSearch, RotateCcw, Settings, ShoppingBag, Star, Users, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { AdminLogoutButton } from "@/components/admin/admin-logout-button";
import { BrandMark } from "@/components/brand/brand-mark";
import { cn } from "@/lib/utils";

const sections = [
  { label: "Workspace", items: [["Dashboard", "/admin/dashboard", Gauge]] },
  { label: "Commerce", items: [["Products", "/admin/products", PackageSearch], ["Orders", "/admin/orders", ShoppingBag], ["Customers", "/admin/customers", ContactRound], ["Reviews", "/admin/reviews", Star]] },
  { label: "Operations", items: [["Inventory", "/admin/inventory", Boxes], ["Payments", "/admin/payments", CreditCard], ["Refunds", "/admin/refunds", RotateCcw]] },
  { label: "System", items: [["Admin access", "/admin/access", Users], ["Settings", "/admin/settings", Settings], ["Audit logs", "/admin/audit-logs", ClipboardList]] },
] as const;

export function AppSidebar({ email, name, open, onClose }: { email: string; name?: string | null; open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  return (
    <aside className={cn("fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-white/8 bg-primary text-primary-foreground shadow-xl transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0", open ? "translate-x-0" : "-translate-x-full")}>
      <div className="flex h-18 items-center justify-between border-b border-white/10 px-5">
        <Link href="/admin/dashboard" aria-label="BROS MAKHANA admin dashboard"><BrandMark className="h-14" sizes="94px" /></Link>
        <button type="button" onClick={onClose} className="grid size-9 place-items-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white lg:hidden" aria-label="Close navigation"><X className="size-4" /></button>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Admin navigation">
        {sections.map((section) => (
          <div key={section.label} className="mb-5">
            <p className="mb-1.5 px-3 text-[0.63rem] font-extrabold uppercase tracking-[0.16em] text-white/35">{section.label}</p>
            <div className="space-y-1">{section.items.map(([label, href, Icon]) => {
              const active = pathname === href || (href !== "/admin/dashboard" && pathname.startsWith(`${href}/`));
              return <Link key={href} href={href} onClick={onClose} aria-current={active ? "page" : undefined} className={cn("flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-bold transition", active ? "bg-accent text-accent-foreground shadow-sm" : "text-primary-foreground/75 hover:bg-white/8 hover:text-primary-foreground")}><Icon className={cn("size-4", !active && "text-primary-foreground/55")} />{label}</Link>;
            })}</div>
          </div>
        ))}
      </nav>
      <div className="border-t border-white/10 p-3">
        {name && <p className="truncate px-3 text-sm font-semibold" title={name}>{name}</p>}
        <p className="truncate px-3 pb-2 text-xs font-medium text-white/40">{email}</p>
        <AdminLogoutButton />
      </div>
    </aside>
  );
}
