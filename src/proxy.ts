import { auth } from "@/lib/auth/server";

export default auth.middleware({
  loginUrl: "/login?next=/checkout",
});

export const config = {
  matcher: ["/checkout", "/account/:path*", "/orders/:path*"],
};
