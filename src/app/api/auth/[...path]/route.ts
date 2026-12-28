import { enforceCustomerAuthRateLimit } from "@/server/customer/rate-limit";
import { auth } from "@/lib/auth/server";
import { ensureRegisteredCustomer } from "@/server/customer/provision";

const handlers = auth.handler();
export const { GET, PUT, DELETE, PATCH } = handlers;

type AuthRule = { action: "login" | "signup" | "forgot" | "reset"; limit: number };
const protectedActions = new Map<string, AuthRule>([
  ["sign-in/email", { action: "login", limit: 8 }],
  ["sign-up/email", { action: "signup", limit: 5 }],
  ["request-password-reset", { action: "forgot", limit: 5 }],
  ["reset-password", { action: "reset", limit: 5 }],
] as const);

export async function POST(request: Request, context: RouteContext<"/api/auth/[...path]">) {
  const path = (await context.params).path.join("/");
  const rule = protectedActions.get(path);
  if (rule) {
    const body = await request.clone().json().catch(() => null);
    const identifier = rule.action === "reset" ? body?.token : body?.email;
    if (typeof identifier !== "string" || !identifier.trim() || identifier.length > 1024) {
      return Response.json({ message: "Invalid authentication request." }, { status: 400 });
    }
    const key = rule.action === "reset" ? identifier.slice(0, 16) : identifier.trim();
    if (!await enforceCustomerAuthRateLimit(rule.action, key, rule.limit)) {
      return Response.json({ message: "Too many attempts. Try again later." }, { status: 429, headers: { "Retry-After": "900" } });
    }
  }
  const response = await handlers.POST(request, context);
  if (response.ok && path === "sign-up/email") {
    const result = await response.clone().json();
    if (result?.user?.id) await ensureRegisteredCustomer(result.user.id);
  }
  return response;
}
