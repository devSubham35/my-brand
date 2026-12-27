import { auth } from "@/lib/auth/server";
import { safeCustomerRedirect } from "@/lib/auth/safe-redirect";
import type { NextRequest } from "next/server";

export default function proxy(request: NextRequest) {
  const returnTo = safeCustomerRedirect(
    `${request.nextUrl.pathname}${request.nextUrl.search}`,
  );

  return auth.middleware({
    loginUrl: `/?auth=login&next=${encodeURIComponent(returnTo)}`,
  })(request);
}

export const config = {
  matcher: ["/checkout", "/account/:path*", "/orders/:path*", "/auth/google/complete"],
};
