"use server";

import { z } from "zod";

import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
  type AuthActionResult,
  type ForgotPasswordInput,
  type LoginInput,
  type ResetPasswordInput,
  type SignupInput,
} from "@/lib/auth/customer-contract";
import { auth } from "@/lib/auth/server";
import { getSiteUrl } from "@/lib/site-url";
import { ensureRegisteredCustomer } from "@/server/customer/provision";
import { enforceCustomerAuthRateLimit } from "@/server/customer/rate-limit";

function invalid(error: z.ZodError): AuthActionResult {
  return {
    ok: false,
    message: "Please correct the highlighted fields.",
    fields: z.flattenError(error).fieldErrors,
  };
}

export async function loginCustomer(input: LoginInput): Promise<AuthActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!(await enforceCustomerAuthRateLimit("login", parsed.data.email, 8))) {
    return { ok: false, message: "Too many sign-in attempts. Wait 15 minutes and try again." };
  }
  try {
    const { data, error } = await auth.signIn.email(parsed.data);
    if (data?.user) await ensureRegisteredCustomer(data.user.id);
    return error
      ? { ok: false, title: "Oops, wrong combo!", message: "Check your email and password." }
      : { ok: true };
  } catch {
    return { ok: false, message: "Sign in could not be completed. Please try again." };
  }
}

export async function signupCustomer(input: SignupInput): Promise<AuthActionResult> {
  const parsed = signupSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!(await enforceCustomerAuthRateLimit("signup", parsed.data.email, 5))) {
    return { ok: false, message: "Too many account requests. Wait 15 minutes and try again." };
  }
  try {
    const { data, error } = await auth.signUp.email({
      name: parsed.data.name,
      email: parsed.data.email,
      password: parsed.data.password,
    });
    if (data?.user) {
      try {
        await ensureRegisteredCustomer(data.user.id);
      } catch {
        return { ok: false, message: "Your account was created. Sign in to finish setting it up." };
      }
    }
    return error
      ? { ok: false, message: "An account with this email may already exist. Try signing in or resetting your password." }
      : { ok: true };
  } catch {
    return { ok: false, message: "Your account could not be created. Please try again." };
  }
}

export async function requestCustomerPasswordReset(
  input: ForgotPasswordInput,
): Promise<AuthActionResult> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!(await enforceCustomerAuthRateLimit("forgot", parsed.data.email, 5))) {
    return { ok: false, message: "Too many reset requests. Wait 15 minutes and try again." };
  }
  try {
    await auth.requestPasswordReset({
      email: parsed.data.email,
      redirectTo: new URL("/reset-password", getSiteUrl()).toString(),
    });
  } catch {
    // Keep the response indistinguishable so this form cannot enumerate accounts.
  }
  return {
    ok: true,
    message: "If an account exists for that email, a password reset link has been sent.",
  };
}

export async function resetCustomerPassword(input: ResetPasswordInput): Promise<AuthActionResult> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!(await enforceCustomerAuthRateLimit("reset", parsed.data.token.slice(0, 16), 5))) {
    return { ok: false, message: "Too many reset attempts. Request a new link and try again later." };
  }
  try {
    const { error } = await auth.resetPassword({
      newPassword: parsed.data.password,
      token: parsed.data.token,
    });
    return error
      ? { ok: false, message: "This reset link is invalid or expired. Request a new one." }
      : { ok: true, message: "Password updated. You can now sign in." };
  } catch {
    return { ok: false, message: "This reset link could not be used. Request a new one." };
  }
}

export async function logoutCustomer(): Promise<void> {
  await auth.signOut();
}
