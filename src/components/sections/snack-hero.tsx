import { ArrowDown, ArrowRight, Asterisk } from "lucide-react";

import type { ProductCardData } from "@/data/products";
import { FlavourShowcase } from "./flavour-showcase";

const artwork = [
  { slug: "pudina-punch", src: "/images/bros-pudina.webp", tone: "mint" },
  { slug: "tandoori-twist", src: "/images/bros-tandoori.webp", tone: "chilli" },
  { slug: "cheesy-chaat", src: "/images/bros-cheesy.webp", tone: "cheese" },
];

export function SnackHero({ products }: { products: ProductCardData[] }) {
  const slides = artwork.flatMap((art) => {
    const product = products.find(({ slug }) => slug === art.slug);
    return product ? [{ ...art, name: product.name }] : [];
  });

  return (
    <section id="top" aria-labelledby="snack-title">
      <div className="snack-width snack-hero">
        <div className="snack-copy">
          <p className="snack-eyebrow" data-intro><Asterisk /> Modern Indian snacking</p>
          <h1 id="snack-title" className="snack-title">
            <span><span data-line>Snack like</span></span>{" "}
            <span><span data-line>a bro.</span></span>
            <i className="snack-rays" aria-hidden="true" />
          </h1>
          <p className="snack-lead" data-intro>
            Light, crispy roasted makhana with a big hit of Indian flavour. One handful is never enough.
          </p>
          <div className="snack-actions" data-intro>
            <a className="snack-cta" href="#flavours">Explore flavours <ArrowRight /></a>
            <a className="snack-link" href="#benefits">Why makhana? <ArrowDown /></a>
          </div>
        </div>
        <FlavourShowcase slides={slides} />
      </div>
      <div className="snack-band" aria-hidden="true">
        <div className="snack-band-track">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i}>
              Bros Makhana <Asterisk /> The everyday crunch <Asterisk />
              Snack like a bro <Asterisk /> Loud Indian flavour <Asterisk />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
