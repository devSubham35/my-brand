import { BadgeCheck, Boxes, MessageCircle } from "lucide-react";

const launchPrinciples = [
  { icon: BadgeCheck, title: "Verified first", copy: "We’ll verify every ingredient, nutrition and pack detail before commercial sale." },
  { icon: Boxes, title: "Batch ready", copy: "Every commercial batch needs traceable packing and stock records." },
  { icon: MessageCircle, title: "Straight talking", copy: "Clear product, delivery and support information from shelf to snack break." },
];

export function TestimonialsSection() {
  return (
    <section className="snack-promises">
      <div className="snack-width snack-section">
        <h2 className="snack-title">Behind every pack.</h2>
        <div className="snack-grid">
          {launchPrinciples.map(({ icon: Icon, title, copy }) => (
            <article key={title}>
              <Icon aria-hidden="true" />
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
