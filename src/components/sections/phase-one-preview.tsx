import Image from "next/image";
import Link from "next/link";
import { ArrowDownRight, ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import styles from "./phase-one-preview.module.css";

export function PhaseOnePreview() {
  return (
    <div data-scroll-group="hero" className={styles.hero}>
      <div data-hero-content className={styles.content}>
        <div className={styles.intro}>
          <p data-scroll-reveal="copy" className={styles.eyebrow}>
            <span data-hero-rule aria-hidden="true" /> Modern Indian snacking
          </p>
          <h1 aria-label="Snack like a bro." className={`${styles.headline} font-display`}>
            <span aria-hidden="true" data-scroll-reveal="heading" className={styles.headlineLead}>Snack like{" "}</span>
            <span aria-hidden="true" data-scroll-reveal="heading" className={styles.headlineMain}>
              {Array.from("a bro.").map((letter, index) => (
                <span data-hero-letter className={styles.letter} key={index}>{letter === " " ? "\u00a0" : letter}</span>
              ))}
            </span>
          </h1>
          <p data-scroll-reveal="copy" className={styles.description}>
            A bold new makhana brand is getting ready for launch. Pudina comes
            first; verified pack details come before commercial sale.
          </p>
          <div data-scroll-reveal="button" className={styles.actions}>
            <Button size="lg" className={styles.primaryAction} asChild>
              <Link href="#flavours">Explore Flavours <ArrowDownRight aria-hidden="true" className="size-5" /></Link>
            </Button>
            <Link href="#benefits" className={styles.secondaryAction}>
              Why Makhana? <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </div>
        <div data-scroll-reveal="image" className={styles.photograph}>
          <Image
            data-hero-photo
            src="/images/makhana-hero.webp"
            alt="Forest green makhana pouch with a bowl of mint-seasoned makhana"
            fill
            priority
            sizes="(min-width: 1024px) 74vw, 100vw"
            className={styles.productImage}
          />
        </div>
        <div className={styles.signature}>
          <div data-scroll-reveal="copy" className={styles.caption}>
            <span>The everyday crunch</span>
            <p>Real makhana. Loud Indian flavour.</p>
          </div>
          <p data-scroll-reveal="copy" className={styles.flavourNote}>
            <span aria-hidden="true">01 /</span> Pudina comes first
          </p>
        </div>
      </div>
    </div>
  );
}
