"use client";

import { Menu } from "lucide-react";
import { useState } from "react";

import { AppSidebar } from "@/components/dashboard/app-sidebar";

export function DashboardShell({ email, name, children }: { email: string; name?: string | null; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <a href="#admin-main" className="fixed left-4 top-4 z-[100] -translate-y-24 rounded-lg bg-accent px-4 py-2 font-bold text-primary shadow-lg transition-transform focus:translate-y-0">Skip to admin content</a>
      {open && <button type="button" className="fixed inset-0 z-40 bg-primary/55 backdrop-blur-[2px] lg:hidden" onClick={() => setOpen(false)} aria-label="Close navigation overlay" />}
      <AppSidebar email={email} name={name} open={open} onClose={() => setOpen(false)} />
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center border-b border-primary/10 bg-card/92 px-4 shadow-sm backdrop-blur lg:hidden">
          <button type="button" onClick={() => setOpen(true)} className="grid size-11 place-items-center rounded-lg border border-primary/15 bg-white text-primary shadow-sm" aria-label="Open navigation"><Menu className="size-5" /></button>
          <span className="ml-3 text-xs font-extrabold uppercase tracking-[0.14em] text-primary/55">Store administration</span>
        </header>
        <main id="admin-main" tabIndex={-1} data-slot="dashboard-content" className="min-w-0 p-4 outline-none sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
