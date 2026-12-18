export type StorefrontNavigationItem = {
  id: "shop" | "benefits" | "story" | "contact";
  label: string;
  href: string;
  hasShopMenu: boolean;
};

export const storefrontNavigationItems = [
  { id: "shop", label: "Shop", href: "/products", hasShopMenu: true },
  { id: "benefits", label: "Why Makhana?", href: "/#benefits", hasShopMenu: false },
  { id: "story", label: "Our Story", href: "/about", hasShopMenu: false },
  { id: "contact", label: "Contact", href: "/contact", hasShopMenu: false },
] as const satisfies readonly StorefrontNavigationItem[];

export function isStorefrontNavigationActive(
  item: StorefrontNavigationItem,
  pathname: string,
  activeHash: string,
): boolean {
  if (item.id === "shop") return pathname.startsWith("/products");
  const [itemPathname, itemHash = ""] = item.href.split("#");
  if (itemHash) return pathname === itemPathname && activeHash === `#${itemHash}`;
  return pathname === item.href;
}
