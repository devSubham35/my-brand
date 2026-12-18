import type { MetadataRoute } from "next";

import { getSiteUrl } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/products/"],
      disallow: [
        "/admin/",
        "/api/",
        "/account/",
        "/cart",
        "/checkout",
        "/forgot-password",
        "/login",
        "/orders/",
        "/reset-password",
        "/signup",
      ],
    },
    sitemap: new URL("/sitemap.xml", siteUrl).toString(),
    host: siteUrl.origin,
  };
}
