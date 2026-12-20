"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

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
import { safeCustomerRedirect } from "@/lib/auth/safe-redirect";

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
      <span className="relative block">
        <Input {...registration} type={visible ? "text" : "password"} autoComplete={autoComplete} placeholder={placeholder} className={inputClassName} />
        <Button type="button" variant="ghost" size="icon" onClick={() => setVisible((value) => !value)} className="absolute right-3 top-1/2 size-8 -translate-y-1/2 text-primary/50" aria-label={visible ? "Hide password" : "Show password"}>
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </Button>
      </span>
      {error && <span className="mt-1.5 block text-xs font-bold text-red-700">{error}</span>}
    </label>
  );
}

function FormMessage({ message, success = false }: { message: string; success?: boolean }) {
  useEffect(() => {
    if (!message) return;
    if (success) toast.success(message);
    else toast.error(message);
  }, [message, success]);

  return null;
}

export function LoginForm({ next, oauthError }: { next?: string; oauthError?: string }) {
  const router = useRouter();
  const [message, setMessage] = useState(
    oauthError === "account_not_linked"
      ? "This Google email already has an account. Sign in with your password first."
      : oauthError
        ? "Google sign-in could not be completed. Please try again or use email and password."
        : "",
  );
  const [socialPending, setSocialPending] = useState(false);
  const destination = safeCustomerRedirect(next);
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
    toast.success("Welcome back.");
    router.replace(destination);
    router.refresh();
  });
  async function signInWithGoogle() {
    setSocialPending(true);
    setMessage("");
    try {
      const errorCallbackURL = new URL("/login", window.location.origin);
      errorCallbackURL.searchParams.set("next", destination);
      errorCallbackURL.searchParams.set("oauthError", "google_sign_in_failed");
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: new URL(destination, window.location.origin).toString(),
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
        {socialPending ? <LoaderCircle className="size-4 animate-spin" /> : <span className="text-base font-black">G</span>}
        Continue with Google
      </Button>
      <div className="flex items-center gap-3 text-[0.65rem] font-black uppercase tracking-[0.16em] text-muted-foreground"><span className="h-px flex-1 bg-primary/10" />or email<span className="h-px flex-1 bg-primary/10" /></div>
      <form noValidate onSubmit={submit} className="space-y-5">
        <FormControls disabled={isSubmitting || socialPending}>
        <label className="block text-sm font-bold text-primary">Email<Input type="email" autoComplete="email" placeholder="you@example.com" className={inputClassName} {...register("email")} />{errors.email && <span className="mt-1.5 block text-xs font-bold text-red-700">{errors.email.message}</span>}</label>
        <PasswordInput label="Password" autoComplete="current-password" placeholder="Enter your password" error={errors.password?.message} registration={register("password")} />
        <div className="text-right"><a href={`/forgot-password?next=${encodeURIComponent(destination)}`} className="text-xs font-bold text-primary hover:underline">Forgot password?</a></div>
        <FormMessage message={message} />
        <Button type="submit" variant="lime" size="lg" className="w-full" disabled={isSubmitting || socialPending}>{isSubmitting ? <><LoaderCircle className="size-4 animate-spin" />Signing in…</> : "Sign in"}</Button>
        </FormControls>
      </form>
      <p className="text-xs leading-5 text-muted-foreground">Google uses Neon&apos;s shared development credentials on this branch. Owner-controlled Google credentials are required before commercial launch.</p>
    </div>
  );
}

export function SignupForm({ next }: { next?: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const destination = safeCustomerRedirect(next);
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
    toast.success("Account created successfully.");
    router.replace(destination);
    router.refresh();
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
      toast.success(result.message ?? "Password updated successfully.");
      router.replace("/login");
    }
  });
  return <form noValidate onSubmit={submit} className="space-y-5"><FormControls disabled={isSubmitting}><input type="hidden" {...register("token")} /><PasswordInput label="New password" autoComplete="new-password" placeholder="Enter a new password" error={errors.password?.message} registration={register("password")} /><PasswordInput label="Confirm new password" autoComplete="new-password" placeholder="Re-enter your new password" error={errors.passwordConfirmation?.message} registration={register("passwordConfirmation")} /><p className="text-xs leading-5 text-muted-foreground">Use 12+ characters with uppercase, lowercase, a number and a symbol.</p><FormMessage message={message} /><Button type="submit" variant="lime" size="lg" className="w-full" disabled={isSubmitting || !token}>{isSubmitting ? <><LoaderCircle className="size-4 animate-spin" />Updating…</> : "Update password"}</Button></FormControls></form>;
}
