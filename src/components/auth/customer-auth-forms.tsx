"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import {
  loginCustomer,
  requestCustomerPasswordReset,
  resetCustomerPassword,
  signupCustomer,
} from "@/app/(storefront)/customer-auth-actions";
import { Button } from "@/components/ui/button";
import { FormControls } from "@/components/ui/form-controls";
import { Input } from "@/components/ui/input";
import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
  type ForgotPasswordInput,
  type LoginInput,
  type ResetPasswordInput,
  type SignupInput,
} from "@/lib/auth/customer-contract";
import { authClient } from "@/lib/auth/client";

const inputClassName = "mt-2 h-12 w-full rounded-xl border border-primary/15 bg-white px-4 pr-12 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-accent/40";

function PasswordInput({
  label,
  autoComplete,
  placeholder,
  error,
  registration,
}: {
  label: string;
  autoComplete: string;
  placeholder: string;
  error?: string;
  registration: React.InputHTMLAttributes<HTMLInputElement>;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <label className="block text-sm font-bold text-primary">
      {label}
      <span className="relative mt-2 block">
        <Input {...registration} type={visible ? "text" : "password"} autoComplete={autoComplete} placeholder={placeholder} className={`${inputClassName} mt-0`} />
        <Button type="button" variant="ghost" size="icon" onClick={() => setVisible((value) => !value)} className="absolute inset-y-0 right-3 my-auto size-8 text-primary/50 active:translate-y-0" aria-label={visible ? "Hide password" : "Show password"}>
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </Button>
      </span>
      {error && <span className="mt-1.5 block text-xs font-bold text-red-700">{error}</span>}
    </label>
  );
}

function FormMessage({ message, success = false }: { message: string; success?: boolean }) {
  if (!message) return null;
  return (
    <p role={success ? "status" : "alert"} className={success ? "text-sm font-bold text-primary" : "text-sm font-bold text-red-700"}>
      {message}
    </p>
  );
}

type AuthFormProps = {
  next?: string;
  onAuthenticated: () => void;
};

export function LoginForm({ next, oauthError, onAuthenticated, onForgot }: AuthFormProps & {
  oauthError?: string;
  onForgot: () => void;
}) {
  const [message, setMessage] = useState(
    oauthError === "account_not_linked"
      ? "This Google email already has an account. Sign in with your password first."
      : oauthError
        ? "Google sign-in could not be completed. Please try again or use email and password."
        : "",
  );
  const [socialPending, setSocialPending] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting }, setError } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  const submit = handleSubmit(async (values) => {
    setMessage("");
    const result = await loginCustomer(values);
    if (!result.ok) {
      setMessage(result.message);
      for (const [field, messages] of Object.entries(result.fields ?? {})) {
        if ((field === "email" || field === "password") && messages[0]) setError(field, { message: messages[0] });
      }
      return;
    }
    onAuthenticated();
  });
  async function signInWithGoogle() {
    setSocialPending(true);
    setMessage("");
    try {
      const errorCallbackURL = new URL("/?auth=login", window.location.origin);
      if (next) errorCallbackURL.searchParams.set("next", next);
      errorCallbackURL.searchParams.set("oauthError", "google_sign_in_failed");
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: window.location.origin + (next ?? window.location.pathname),
        errorCallbackURL: errorCallbackURL.toString(),
      });
      if (result.error) setMessage("Google sign-in could not be completed.");
    } catch {
      setMessage("Google sign-in could not be completed.");
    } finally {
      setSocialPending(false);
    }
  }
  return (
    <div className="space-y-5">
      <Button type="button" variant="outline" size="lg" className="w-full" onClick={signInWithGoogle} disabled={socialPending || isSubmitting}>
        {socialPending ? <LoaderCircle className="size-5 animate-spin" /> : (
          <svg aria-hidden="true" className="size-5" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.75h3.57c2.09-1.92 3.28-4.74 3.28-8.07Z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.68l-3.57-2.75c-.98.66-2.23 1.05-3.71 1.05-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z" />
            <path fill="#FBBC05" d="M5.84 14.09a6.6 6.6 0 0 1 0-4.18V7.07H2.18a11 11 0 0 0 0 9.86l3.66-2.84Z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.2 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z" />
          </svg>
        )}
        Continue with Google
      </Button>
      <div className="flex items-center gap-3 text-[0.65rem] font-black uppercase tracking-[0.16em] text-muted-foreground"><span className="h-px flex-1 bg-primary/10" />or email<span className="h-px flex-1 bg-primary/10" /></div>
      <form noValidate onSubmit={submit} className="space-y-5">
        <FormControls disabled={isSubmitting || socialPending}>
        <label className="block text-sm font-bold text-primary">Email<Input type="email" autoComplete="email" placeholder="you@example.com" className={inputClassName} {...register("email")} />{errors.email && <span className="mt-1.5 block text-xs font-bold text-red-700">{errors.email.message}</span>}</label>
        <PasswordInput label="Password" autoComplete="current-password" placeholder="Enter your password" error={errors.password?.message} registration={register("password")} />
        <div className="text-right">
          <button type="button" className="cursor-pointer text-sm font-bold text-primary hover:underline" onClick={onForgot}>Forgot password?</button>
        </div>
        <FormMessage message={message} />
        <Button type="submit" variant="lime" size="lg" className="w-full" disabled={isSubmitting || socialPending}>{isSubmitting ? <><LoaderCircle className="size-4 animate-spin" />Signing in…</> : "Sign in"}</Button>
        </FormControls>
      </form>
    </div>
  );
}

export function SignupForm({ onAuthenticated }: AuthFormProps) {
  const [message, setMessage] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting }, setError } = useForm<SignupInput>({
    resolver: zodResolver(signupSchema),
    defaultValues: { name: "", email: "", password: "", passwordConfirmation: "" },
  });
  const submit = handleSubmit(async (values) => {
    setMessage("");
    const result = await signupCustomer(values);
    if (!result.ok) {
      setMessage(result.message);
      for (const [field, messages] of Object.entries(result.fields ?? {})) {
        if ((field === "name" || field === "email" || field === "password" || field === "passwordConfirmation") && messages[0]) setError(field, { message: messages[0] });
      }
      return;
    }
    onAuthenticated();
  });
  return (
    <form noValidate onSubmit={submit} className="space-y-5">
      <FormControls disabled={isSubmitting}>
      <label className="block text-sm font-bold text-primary">Full name<Input autoComplete="name" placeholder="Enter your full name" className={inputClassName} {...register("name")} />{errors.name && <span className="mt-1.5 block text-xs font-bold text-red-700">{errors.name.message}</span>}</label>
      <label className="block text-sm font-bold text-primary">Email<Input type="email" autoComplete="email" placeholder="you@example.com" className={inputClassName} {...register("email")} />{errors.email && <span className="mt-1.5 block text-xs font-bold text-red-700">{errors.email.message}</span>}</label>
      <PasswordInput label="Password" autoComplete="new-password" placeholder="Create a strong password" error={errors.password?.message} registration={register("password")} />
      <PasswordInput label="Confirm password" autoComplete="new-password" placeholder="Re-enter your password" error={errors.passwordConfirmation?.message} registration={register("passwordConfirmation")} />
      <p className="text-xs leading-5 text-muted-foreground">Use 12+ characters with uppercase, lowercase, a number and a symbol.</p>
      <FormMessage message={message} />
      <Button type="submit" variant="lime" size="lg" className="w-full" disabled={isSubmitting}>{isSubmitting ? <><LoaderCircle className="size-4 animate-spin" />Creating account…</> : "Create account"}</Button>
      </FormControls>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ForgotPasswordInput>({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: "" } });
  const submit = handleSubmit(async (values) => {
    const result = await requestCustomerPasswordReset(values);
    setSuccess(result.ok);
    setMessage(result.message ?? "");
  });
  return <form noValidate onSubmit={submit} className="space-y-5"><FormControls disabled={isSubmitting}><label className="block text-sm font-bold text-primary">Email<Input type="email" autoComplete="email" placeholder="you@example.com" className={inputClassName} {...register("email")} />{errors.email && <span className="mt-1.5 block text-xs font-bold text-red-700">{errors.email.message}</span>}</label><FormMessage message={message} success={success} /><Button type="submit" variant="lime" size="lg" className="w-full" disabled={isSubmitting}>{isSubmitting ? <><LoaderCircle className="size-4 animate-spin" />Sending…</> : "Send reset link"}</Button></FormControls></form>;
}

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ResetPasswordInput>({ resolver: zodResolver(resetPasswordSchema), defaultValues: { token, password: "", passwordConfirmation: "" } });
  const submit = handleSubmit(async (values) => {
    const result = await resetCustomerPassword(values);
    setMessage(result.ok ? "" : (result.message ?? ""));
    if (result.ok) {
      router.replace("/?auth=login");
    }
  });
  return <form noValidate onSubmit={submit} className="space-y-5"><FormControls disabled={isSubmitting}><input type="hidden" {...register("token")} /><PasswordInput label="New password" autoComplete="new-password" placeholder="Enter a new password" error={errors.password?.message} registration={register("password")} /><PasswordInput label="Confirm new password" autoComplete="new-password" placeholder="Re-enter your new password" error={errors.passwordConfirmation?.message} registration={register("passwordConfirmation")} /><p className="text-xs leading-5 text-muted-foreground">Use 12+ characters with uppercase, lowercase, a number and a symbol.</p><FormMessage message={message} /><Button type="submit" variant="lime" size="lg" className="w-full" disabled={isSubmitting || !token}>{isSubmitting ? <><LoaderCircle className="size-4 animate-spin" />Updating…</> : "Update password"}</Button></FormControls></form>;
}
