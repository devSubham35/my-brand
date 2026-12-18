import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getProducts } from "@/data/products";

const headerProductNames = ["Pudina Makhana", "Tandoori Twist", "Cheesy Chaat"];

export default async function StorefrontLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const products = await getProducts();
  const shopProducts = headerProductNames.flatMap((name) => {
    const product = products.find((item) => item.name === name);
    return product ? [{ label: product.name, href: `/products/${product.slug}` }] : [];
  });

  return (
    <>
      <SiteHeader shopProducts={shopProducts} />
      <main className="overflow-x-clip">{children}</main>
      <SiteFooter />
    </>
  );
}
