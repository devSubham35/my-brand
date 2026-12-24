import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { StorefrontFooter } from "@/components/layout/storefront-footer";
import { QueryProvider } from "@/components/providers/query-provider";
import { getShopNavigationProducts } from "@/data/products";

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
      <main className="overflow-x-clip">{children}</main>
      <StorefrontFooter><SiteFooter /></StorefrontFooter>
    </QueryProvider>
  );
}
