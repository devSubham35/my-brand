import { ArrowUpRight, Headphones, Mail, MessageCircleMore, Package, Phone, RotateCcw, Truck } from "lucide-react";
import Link from "next/link";

import { getSupportDetails } from "@/data/support";

export const metadata = { title: "Account help", robots: { index: false, follow: false } };

const topics = [
  [Package, "Track an order", "/account/orders"],
  [Truck, "Shipping & delivery", "/shipping-policy"],
  [RotateCcw, "Returns & refunds", "/returns-refunds"],
] as const;

export default async function AccountHelpPage() {
  const { email, phone, dialNumber, hours, instructions, correspondence } = await getSupportDetails();
  return (
    <div>
      <header className="crew-banner help-banner">
        <p><Headphones /> Support</p>
        <h1>Need a hand?</h1>
        <div className="help-art" aria-hidden="true"><MessageCircleMore /></div>
      </header>
      <div className="crew-help">
        <section>
          <h2>Quick answers</h2>
          {topics.map(([Icon, label, href]) => (
            <Link key={href} href={href}><Icon />{label}<ArrowUpRight className="ml-auto" /></Link>
          ))}
        </section>
        <section>
          <h2>Talk to the team</h2>
          {email && <a href={`mailto:${email}`}><Mail />{email}</a>}
          {phone && (dialNumber && /^\+?\d+$/.test(dialNumber)
            ? <a href={`tel:${dialNumber}`}><Phone />{phone}</a>
            : <p>{phone}</p>)}
          {hours && <p>{hours}</p>}
          {correspondence && <Link href="/contact">Mailing address <ArrowUpRight /></Link>}
          {email || phone || correspondence
            ? instructions && <p>{instructions}</p>
            : <p>Support contact details are currently unavailable.</p>}
        </section>
      </div>
    </div>
  );
}
