import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";
import { z } from "zod";

import { auth } from "@/lib/auth/server";
import { safeCustomerRedirect } from "@/lib/auth/safe-redirect";

export type CustomerIdentity = {
  authUserId: string;
  name: string;
  email: string;
};

export class CustomerAuthorizationError extends Error {
  constructor() {
    super("Authentication required.");
    this.name = "CustomerAuthorizationError";
  }
}

export const getCustomerIdentity = cache(async (): Promise<CustomerIdentity | null> => {
  const { data: session } = await auth.getSession();
  const parsed = z
    .object({
      id: z.uuid(),
      name: z.string().trim().min(1).max(100),
      email: z.string().email().max(254),
    })
    .safeParse(session?.user);
  if (!parsed.success) return null;
  return {
    authUserId: parsed.data.id,
    name: parsed.data.name,
    email: parsed.data.email.toLowerCase(),
  };
});

export const requireCustomer = cache(async (): Promise<CustomerIdentity> => {
  const customer = await getCustomerIdentity();
  if (!customer) throw new CustomerAuthorizationError();
  return customer;
});

export async function requireCustomerPage(returnTo: string): Promise<CustomerIdentity> {
  const customer = await getCustomerIdentity();
  if (customer) return customer;
  const destination = safeCustomerRedirect(returnTo);
  redirect(`/?auth=login&next=${encodeURIComponent(destination)}`);
}
