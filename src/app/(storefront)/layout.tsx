import { SiteFooter } from "@/components/layout/site-footer";
import { StorefrontReviewPrompt } from "@/components/account/review-editor";
import { SiteHeader } from "@/components/layout/site-header";
import { QueryProvider } from "@/components/providers/query-provider";
import { getShopNavigationProducts } from "@/data/products";

import "@fontsource/anton/latin-400.css";
import "@/components/sections/snack-home.css";
import "./storefront.css";

export default async function StorefrontLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const products = await getShopNavigationProducts();
  const shopProducts = products.map((product) => ({
    id: product.id,
    label: product.name,
    href: `/products/${product.slug}`,
  }));

  return (
    <QueryProvider>
      <SiteHeader shopProducts={shopProducts} />
      <main className="storefront overflow-x-clip">{children}</main>
      <SiteFooter />
      <StorefrontReviewPrompt />
    </QueryProvider>
  );
}
