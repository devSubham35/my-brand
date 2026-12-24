import { ArrowUpRight, Leaf, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import Image from "next/image";

import { BrandMark } from "@/components/brand/brand-mark";
import { Button } from "@/components/ui/button";

const benefits = [
  { icon: Leaf, title: "Makhana first", copy: "A familiar Indian snack at the centre of every pack." },
  { icon: ShieldCheck, title: "Verified details", copy: "Ingredients and nutrition are published only after review." },
  { icon: Sparkles, title: "Bold identity", copy: "A bright, confident brand made for modern snack shelves." },
];

export function BrandSections() {
  return (
    <>
      <div data-scroll-group="benefits" id="benefits" className="scroll-mt-24 bg-primary px-4 py-16 text-primary-foreground sm:px-8 sm:py-20 lg:px-12 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <p data-scroll-reveal="copy" className="text-xs font-black uppercase tracking-[0.22em] text-accent">Why makhana?</p>
          <div data-benefits-layout className="mt-4 grid gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:items-end">
            <div data-benefits-intro>
            <h2 data-scroll-reveal="heading" className="max-w-2xl font-display text-[clamp(3rem,9vw,5rem)] leading-[0.86] uppercase tracking-[-0.06em]">
              Familiar crunch. New snack energy.
            </h2>
              <div data-benefits-art data-scroll-reveal="image" className="hidden" aria-hidden="true">
                <Image src="/images/scroll/floating-makhana.png" alt="" width={1254} height={1254} sizes="(max-width: 1023px) 208px, 448px" />
              </div>
            </div>
            <div data-scroll-cards className="grid gap-4 sm:grid-cols-3">
              {benefits.map(({ icon: Icon, title, copy }, index) => (
                <article key={title} className="group relative overflow-hidden rounded-[1.75rem] border border-primary-foreground/15 bg-primary-foreground/[0.055] p-6 transition hover:-translate-y-1 hover:border-accent/45 hover:bg-primary-foreground/[0.085]">
                  <span className="absolute right-5 top-4 font-display text-4xl text-white/[0.06]">0{index + 1}</span>
                  <span className="grid size-11 place-items-center rounded-full bg-accent/10"><Icon className="size-5 text-accent" /></span>
                  <h3 className="mt-5 text-lg font-black tracking-[-0.02em]">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-primary-foreground/60">{copy}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div data-scroll-group="story" id="story" className="scroll-mt-24 bg-secondary px-4 py-16 text-primary sm:px-8 sm:py-20 lg:px-12 lg:py-24">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.92fr_1.08fr] lg:items-center lg:gap-16">
          <div data-scroll-reveal="image" className="brand-grid relative min-h-[21rem] overflow-hidden rounded-[2.25rem] border border-primary/10 bg-accent sm:min-h-[27rem] sm:rounded-[3rem]">
            <div className="absolute -right-16 -top-16 size-64 rounded-full border-[2.5rem] border-primary/10" />
            <div className="absolute inset-7 flex rotate-[-3deg] flex-col items-center justify-center rounded-[2rem] bg-primary px-8 text-center shadow-[14px_14px_0_rgba(247,247,239,0.9)] sm:inset-12 sm:rounded-[2.5rem]">
              <BrandMark className="h-auto w-full max-w-[20rem]" />
              <p className="mt-5 text-xs font-black uppercase tracking-[0.25em] text-accent">Snack like a bro.</p>
            </div>
          </div>
          <div>
            <p data-scroll-reveal="copy" className="text-xs font-black uppercase tracking-[0.22em] text-primary/55">Our story</p>
            <h2 data-scroll-reveal="heading" className="mt-4 font-display text-[clamp(3rem,9vw,5rem)] leading-[0.87] uppercase tracking-[-0.06em]">
              BROS MAKHANA. Built to bring the energy.
            </h2>
            <p data-scroll-reveal="copy" className="mt-6 max-w-xl text-base font-medium leading-8 text-primary/70">
              We are building a modern Indian snack brand with a bold point of view. Pudina Makhana is our first planned product, and every ingredient, nutrition and pack detail will be verified before commercial sale.
            </p>
            <Button data-scroll-reveal="button" variant="outline" className="mt-7 border-primary/20" asChild><Link href="/about">Read Our Story <ArrowUpRight className="size-4" /></Link></Button>
          </div>
        </div>
      </div>
    </>
  );
}
