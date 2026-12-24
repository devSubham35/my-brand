import { Asterisk } from "lucide-react";
import type { ReactNode } from "react";
import Link from "next/link";

export function CustomerAuthShell({
  eyebrow,
  title,
  description,
  children,
  footer,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <section className="store-page snack-width auth-spread">
      <div className="auth-art">
        <p className="snack-title">Your crunch.<br /><em>Your account.</em></p>
        <p className="mt-6 max-w-sm leading-7">
          Browse freely. Sign in only when you are ready to checkout, pay or view your orders.
        </p>
      </div>
      <div className="auth-form">
        <p className="snack-eyebrow"><Asterisk />{eyebrow}</p>
        <h1 className="snack-title">{title}</h1>
        <p className="mt-4 text-sm leading-6 text-muted-foreground">{description}</p>
        <div className="mt-8">{children}</div>
        <div className="mt-7 border-t border-primary/10 pt-6 text-center text-sm text-muted-foreground">{footer}</div>
        <Link href="/" className="mt-5 block text-center text-xs font-bold text-primary/80 hover:text-primary">Back to store</Link>
      </div>
    </section>
  );
}
