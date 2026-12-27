import { ArrowRight, Package, Popcorn, Zap } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { OrdersTable } from "@/components/account/orders-table";
import { OrderDetails } from "@/components/account/order-details";
import { CrunchMascot } from "@/components/brand/crunch-mascot";
import { ProductCardActions } from "@/components/products/product-card-actions";
import { ProductImage } from "@/components/products/product-image";
import { getAccountPicks } from "@/data/products";
import { formatPrice } from "@/lib/format";
import { getCustomerOrders } from "@/server/customer/account-service";
import { requireCustomerPage } from "@/server/customer/auth";

export const metadata: Metadata = { title: "My account", robots: { index: false, follow: false } };

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const { order } = await searchParams;
  const customer = await requireCustomerPage("/account");
  const [{ orders }, picks] = await Promise.all([
    getCustomerOrders(customer.authUserId, { limit: 3 }),
    getAccountPicks().catch((error) => {
      console.error("Could not load account recommendations", error);
      return [];
    }),
  ]);
  return (
    <div className="account-overview">
      <OrderDetails reference={order} returnTo="/account" authUserId={customer.authUserId} />
      <header className="account-welcome">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-black tracking-widest uppercase"><Zap size={16} fill="currentColor" /> Crunch crew</p>
          <h1>Hey, {customer.name.trim().split(/\s+/)[0] || "Bro"}!</h1>
          <Link href="/products">Shop flavours <ArrowRight size={16} /></Link>
        </div>
        <div className="account-art" aria-hidden="true"><CrunchMascot /></div>
      </header>
      {orders.length > 0 && (
        <div className="account-heading">
          <h2><Package /> Recent orders</h2>
          <Link href="/account/orders">View all orders <ArrowRight size={16} /></Link>
        </div>
      )}
      {orders.length === 0 ? (
        <div className="mt-6 flex items-center gap-3 rounded-2xl bg-secondary/50 p-4 text-sm">
          <Package aria-hidden="true" className="shrink-0" />
          <p>Your first order will appear here. Pick a flavour to get started!</p>
        </div>
      ) : (
        <OrdersTable orders={orders} label="Recent orders" returnTo="/account" />
      )}
      {picks.length > 0 && (
        <section>
          <div className="account-heading">
            <h2><Popcorn aria-hidden="true" /> Your next crunch</h2>
            <Link href="/products">View all <ArrowRight size={16} /></Link>
          </div>
          <div className="account-picks">
            {picks.map(product => (
              <article key={product.id}>
                <Link href={`/products/${product.slug}`}>
                  <div className="pick-photo">
                    <ProductImage src={product.imageUrl} alt="" fill sizes="(max-width: 640px) 100px, 300px" className="object-contain p-3" />
                  </div>
                  <h3>{product.name} <span className="whitespace-nowrap text-xs font-medium tracking-normal text-muted-foreground">({product.packSizeGrams} g)</span></h3>
                </Link>
                <div className="pick-footer">
                  <div className="flex flex-wrap items-baseline gap-x-1.5">
                    <strong>{formatPrice(product.pricePaise)}</strong>
                    {product.compareAtPricePaise !== null && product.compareAtPricePaise > product.pricePaise && (
                      <del className="text-sm text-muted-foreground">
                        <span className="sr-only">Original price </span>{formatPrice(product.compareAtPricePaise)}
                      </del>
                    )}
                  </div>
                  <ProductCardActions product={product} compact className="w-32 max-w-[55%] justify-end" />
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
