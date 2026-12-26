import { z } from "zod";

const email = z.string().trim().toLowerCase().email("Enter a valid email address").max(254);
const password = z.string().max(128, "Password is too long").regex(/\S/, "Enter your password");

export const loginSchema = z.object({
  email,
  password,
});

export const signupSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your full name").max(100),
    email,
    password,
    passwordConfirmation: z.string(),
  })
  .refine(({ password: value, passwordConfirmation }) => value === passwordConfirmation, {
    message: "Passwords do not match",
    path: ["passwordConfirmation"],
  });

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1),
    password,
    passwordConfirmation: z.string(),
  })
  .refine(({ password: value, passwordConfirmation }) => value === passwordConfirmation, {
    message: "Passwords do not match",
    path: ["passwordConfirmation"],
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export type AuthActionResult =
  | { ok: true; message?: string }
  | { ok: false; message: string; title?: string; fields?: Record<string, string[]> };
