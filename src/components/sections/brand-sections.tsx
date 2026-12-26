import { ArrowUpRight, Flame, Leaf, Sprout } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const benefits = [
  {
    icon: Flame,
    title: "Crunch without the deep fryer",
    copy: "We roast our makhana for a crisp bite. Roasting can use less oil than deep-frying.",
  },
  {
    icon: Sprout,
    title: "Plant protein",
    copy: "Those airy puffs are popped water lily seeds. They naturally contain protein, which helps maintain muscle.",
  },
  {
    icon: Leaf,
    title: "A little fibre in every handful",
    copy: "Makhana adds dietary fibre to your day. Fibre helps keep digestion moving.",
  },
];

export function BrandSections() {
  return (
    <>
      <section id="benefits" className="snack-benefits">
        <div className="snack-width snack-section">
          <div className="snack-benefits-copy">
            <p className="snack-eyebrow">Why makhana?</p>
            <h2 className="snack-title">Light bites.<br /><em>Big crunch.</em></h2>
            <div className="snack-list">
              {benefits.map(({ icon: Icon, title, copy }) => (
                <article key={title}>
                  <Icon aria-hidden="true" />
                  <div><h3>{title}</h3><p>{copy}</p></div>
                </article>
              ))}
            </div>
          </div>
        </div>
        <div className="snack-bowl">
          <Image src="/images/bros-bowl.webp" fill sizes="100vw" alt="Roasted makhana falling into a bowl with fresh mint" />
        </div>
      </section>

      <section id="story" className="snack-width snack-section snack-story">
        <div className="snack-story-image">
          <Image src="/images/bros-seasoning.webp" fill sizes="(max-width: 760px) 95vw, 48vw" alt="Spices being sprinkled on roasted makhana in a terracotta bowl" />
        </div>
        <div className="snack-story-copy">
          <p className="snack-eyebrow">Our story</p>
          <h2 className="snack-title">It started<br />with <em>pudina.</em></h2>
          <p className="snack-lead">We’re building Bros Makhana around a familiar Indian snack. Our first planned flavour pairs the gentle crunch of makhana with the bright, minty kick of pudina.</p>
          <Link className="snack-cta" href="/about">Read our story <ArrowUpRight /></Link>
        </div>
      </section>
    </>
  );
}
