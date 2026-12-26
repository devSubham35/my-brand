import { Asterisk } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";

type ContentSection = {
  title: string;
  content: ReactNode;
};

export function OwnerInput({ children }: { children: ReactNode }) {
  return (
    <span className="inline-block rounded-md border border-primary/20 bg-accent/30 px-2 py-0.5 font-bold text-primary">
      [OWNER INPUT REQUIRED: {children}]
    </span>
  );
}

export function ContentPage({
  eyebrow,
  title,
  intro,
  illustration,
  showcase,
  sections,
}: {
  eyebrow: string;
  title: string;
  intro: ReactNode;
  illustration?: string;
  showcase?: ReactNode;
  sections: ContentSection[];
}) {
  return (
    <article className="store-page snack-width editorial">
      <header>
        <p className="snack-eyebrow"><Asterisk />{eyebrow}</p>
        <h1 className="snack-title">{title}</h1>
        <div className="mt-6 max-w-lg leading-7">{intro}</div>
        {illustration && (
          <div className="editorial-photo">
            <Image loading="eager" src={illustration} alt="" fill sizes="(min-width: 900px) 38vw, 90vw" className="object-cover" />
          </div>
        )}
      </header>
      <div className="editorial-body">
        {sections.map((section) => (
          <section key={section.title}>
            <h2 className="text-2xl font-extrabold tracking-tight">{section.title}</h2>
            <div className="mt-3 space-y-4 leading-7 text-muted-foreground">{section.content}</div>
          </section>
        ))}
      </div>
      {showcase && <div className="editorial-showcase">{showcase}</div>}
    </article>
  );
}
