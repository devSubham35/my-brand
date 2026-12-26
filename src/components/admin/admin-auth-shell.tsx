import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { BrandMark } from "@/components/brand/brand-mark";

type Props = { title: string; description?: string; children: ReactNode; login?: boolean };

export function AdminAuthShell({ title, description, children, login }: Props) {
  return (
    <main className="admin-login grid min-h-dvh place-items-center px-4 py-8">
      <div className="grid w-full min-w-0 max-w-md gap-6">
        <section aria-labelledby="login-title" className="min-w-0 overflow-hidden rounded-3xl bg-card shadow-[0_18px_50px_-16px_rgba(71,38,12,0.24)] ring-1 ring-primary/10">
          <header className="flex justify-center border-b-4 border-accent py-5">
            <BrandMark className="h-20" sizes="140px" />
          </header>
          <div className="px-6 py-8 sm:px-10 sm:py-9">
            <h1 id="login-title" className="text-center text-3xl font-extrabold tracking-tight text-primary">{title}</h1>
            {description && <p className="mt-2 text-center text-sm leading-5 text-muted-foreground">{description}</p>}
            {children}
          </div>
        </section>
        <Link href={login ? "/" : "/admin/login"} className="inline-flex items-center gap-2 justify-self-center rounded-sm text-sm font-bold text-muted-foreground hover:text-primary focus-visible:outline-ring">
          <ArrowLeft className="size-4" aria-hidden="true" /> {login ? "Back to store" : "Back to admin sign in"}
        </Link>
      </div>
    </main>
  );
}
