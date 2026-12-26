import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";

import { BrandMark } from "@/components/brand/brand-mark";
import { CrunchMascot } from "@/components/brand/crunch-mascot";
import styles from "./not-found.module.css";

export const metadata = { title: "404 · Page not found" };

export default function NotFound() {
  return (
    <main className={styles.page}>
      <Link href="/" aria-label="Bros Makhana home" className="rounded-2xl bg-[#261914] px-4 py-2">
        <BrandMark className="h-12 sm:h-14" sizes="100px" />
      </Link>
      <div className="my-auto flex flex-col items-center py-10">
        <div aria-hidden="true" className={styles.art}>
          <span>4</span>
          <div><CrunchMascot /></div>
          <span>4</span>
        </div>
        <h1 className="font-display text-[clamp(1.8rem,5vw,4rem)] leading-tight tracking-tight uppercase">
          <span className="sr-only">404. </span>Who ate <span className="text-[#b53e0a]">this page?</span>
        </h1>
        <p className="mt-3 max-w-sm text-base font-medium text-[#624637] sm:text-lg">
          We couldn’t find this page. Let’s get you back to the crunch.
        </p>
        <div className="mt-7 flex w-full flex-col justify-center gap-3 px-3 sm:flex-row">
          <Link href="/products" className="inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-[#261914] px-6 font-bold text-white transition-colors hover:bg-[#503022]">
            Explore flavours <ArrowRight size={18} aria-hidden />
          </Link>
          <Link href="/" className="inline-flex min-h-12 items-center justify-center gap-3 rounded-full border-2 border-[#261914] px-6 font-bold transition-colors hover:bg-[#ffe3b7]">
            <ArrowLeft size={18} aria-hidden /> Back home
          </Link>
        </div>
      </div>
    </main>
  );
}
