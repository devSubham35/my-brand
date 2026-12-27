import { auth } from "@/lib/auth/server";
import { ensureRegisteredCustomer } from "@/server/customer/provision";

const handlers = auth.handler();
export const { GET, PUT, DELETE, PATCH } = handlers;

export async function POST(request: Request, context: RouteContext<"/api/auth/[...path]">) {
  const response = await handlers.POST(request, context);
  if (response.ok && (await context.params).path.join("/") === "sign-up/email") {
    const result = await response.clone().json();
    if (result?.user?.id) await ensureRegisteredCustomer(result.user.id);
  }
  return response;
}
