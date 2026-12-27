import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/lib/auth/server";
import { ensureRegisteredCustomer } from "@/server/customer/provision";

export async function GET(request: NextRequest) {
  const { data: session } = await auth.getSession();
  if (!session?.user) return NextResponse.redirect(new URL("/?auth=login", request.url));
  await ensureRegisteredCustomer(session.user.id);

  const next = request.nextUrl.searchParams.get("next");
  const destination = new URL("/account", request.url);
  if (next?.startsWith("/") && !next.startsWith("//") && !next.includes("\\")) {
    const path = new URL(next, destination);
    destination.pathname = path.pathname;
    destination.search = path.search;
  }
  if (request.nextUrl.searchParams.has("signup")) destination.searchParams.set("welcome", "signup");
  return NextResponse.redirect(destination);
}
