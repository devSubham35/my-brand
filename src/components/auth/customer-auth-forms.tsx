"use client";

import { GoogleIcon } from "@/components/common/google-icon";
import { FormButton, InputForm } from "@/components/ui/input-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert, Eye, EyeOff, LoaderCircle, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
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
        <Input required {...registration} type={visible ? "text" : "password"} autoComplete={autoComplete} placeholder={placeholder} className={`${inputClassName} mt-0`} />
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
  if (success) return <p role="status" className="text-sm font-bold text-primary">{message}</p>;
  return (
    <p role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm font-semibold leading-5 text-red-800">
      <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-red-600" />
      <span className="min-w-0 wrap-anywhere">{message}</span>
    </p>
  );
}

type AuthFormProps = {
  next?: string;
  onAuthenticated: () => void;
};

export function LoginForm({ next, oauthError, onAuthenticated, onForgot, onSignup }: AuthFormProps & {
  oauthError?: string;
  onForgot: () => void;
  onSignup: () => void;
}) {
  const banner = useRef<HTMLDivElement>(null);
  const [title, setTitle] = useState<string>();
  const [message, setMessage] = useState(
    oauthError === "account_not_linked"
      ? "This Google email already has an account. Sign in with your password first."
      : oauthError
        ? "Google sign-in could not be completed. Please try again or use email and password."
        : "",
  );
  const [socialPending, setSocialPending] = useState(false);
  useEffect(() => {
    if (message) banner.current?.scrollIntoView({ block: "nearest" });
  }, [message]);
  const { register, handleSubmit, formState: { errors, isSubmitting }, setError } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  const submit = handleSubmit(async (values) => {
    setMessage("");
    const result = await loginCustomer(values);
    if (!result.ok) {
      setTitle(result.title);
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
    setTitle(undefined);
    setMessage("");
    try {
      const errorCallbackURL = new URL("/?auth=login", window.location.origin);
      if (next) errorCallbackURL.searchParams.set("next", next);
      errorCallbackURL.searchParams.set("oauthError", "google_sign_in_failed");
      const destination = new URL(window.location.origin + (next ?? window.location.pathname));
      destination.searchParams.set("welcome", "login");
      const callback = new URL("/auth/google/complete", window.location.origin);
      callback.searchParams.set("next", destination.pathname + destination.search);
      const callbackURL = callback.toString();
      callback.searchParams.set("signup", "1");
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL,
        newUserCallbackURL: callback.toString(),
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
    <>
    <div className="space-y-5">
      <Button type="button" variant="outline" size="lg" className="w-full" onClick={signInWithGoogle} disabled={socialPending || isSubmitting}>
        {socialPending ? <LoaderCircle className="size-5 animate-spin" /> : (
          <GoogleIcon className="size-5" />
        )}
        Continue with Google
      </Button>
      <div className="flex items-center gap-3 text-[0.65rem] font-black uppercase tracking-[0.16em] text-muted-foreground"><span className="h-px flex-1 bg-primary/10" />or email<span className="h-px flex-1 bg-primary/10" /></div>
      <InputForm noValidate onSubmit={submit} className="space-y-5">
        <FormControls disabled={isSubmitting || socialPending}>
        <label className="block text-sm font-bold text-primary">Email<Input required type="email" autoComplete="email" placeholder="you@example.com" className={inputClassName} {...register("email")} />{errors.email && <span className="mt-1.5 block text-xs font-bold text-red-700">{errors.email.message}</span>}</label>
        <PasswordInput label="Password" autoComplete="current-password" placeholder="Enter your password" error={errors.password?.message} registration={register("password")} />
        <div className="text-right">
          <button type="button" className="cursor-pointer text-sm font-bold text-primary hover:underline" onClick={onForgot}>Forgot password?</button>
        </div>
        <FormButton type="submit" variant="lime" size="lg" className="w-full" disabled={isSubmitting || socialPending}>{isSubmitting ? <><LoaderCircle className="size-4 animate-spin" />Signing in…</> : "Sign in"}</FormButton>
        </FormControls>
      </InputForm>
    </div>
    <div className="auth-switch">
      New here? <button type="button" onClick={onSignup}>Create an account</button>
    </div>
    {message && (
      <div ref={banner} className="mt-auto pt-6">
        <div className="flex items-center gap-3 rounded-xl border border-[#f4bca8] bg-[#ffede4] py-3 pl-3.5 pr-2 text-[#752a18]">
          <CircleAlert aria-hidden="true" className="size-6 shrink-0 fill-[#ba4221] text-white" />
          <div role="alert" className="min-w-0 flex-1 wrap-anywhere">
            <p className="text-sm font-extrabold">{title ?? "Couldn’t sign in"}</p>
            <p className="mt-0.5 text-[13px] leading-5">{message}</p>
          </div>
          <button type="button" aria-label="Dismiss sign-in error" onClick={() => setMessage("")}
            className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-black/5">
            <X className="size-4" />
          </button>
        </div>
      </div>
    )}
    </>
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
    <InputForm noValidate onSubmit={submit} className="space-y-5">
      <FormControls disabled={isSubmitting}>
      <label className="block text-sm font-bold text-primary">Full name<Input required autoComplete="name" placeholder="Enter your full name" className={inputClassName} {...register("name")} />{errors.name && <span className="mt-1.5 block text-xs font-bold text-red-700">{errors.name.message}</span>}</label>
      <label className="block text-sm font-bold text-primary">Email<Input required type="email" autoComplete="email" placeholder="you@example.com" className={inputClassName} {...register("email")} />{errors.email && <span className="mt-1.5 block text-xs font-bold text-red-700">{errors.email.message}</span>}</label>
      <PasswordInput label="Password" autoComplete="new-password" placeholder="Create a password" error={errors.password?.message} registration={register("password")} />
      <PasswordInput label="Confirm password" autoComplete="new-password" placeholder="Re-enter your password" error={errors.passwordConfirmation?.message} registration={register("passwordConfirmation")} />
      <FormMessage message={message} />
      <FormButton type="submit" variant="lime" size="lg" className="w-full" disabled={isSubmitting}>{isSubmitting ? <><LoaderCircle className="size-4 animate-spin" />Creating account…</> : "Create account"}</FormButton>
      </FormControls>
    </InputForm>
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
  return <InputForm noValidate onSubmit={submit} className="space-y-5"><FormControls disabled={isSubmitting}><label className="block text-sm font-bold text-primary">Email<Input required type="email" autoComplete="email" placeholder="you@example.com" className={inputClassName} {...register("email")} />{errors.email && <span className="mt-1.5 block text-xs font-bold text-red-700">{errors.email.message}</span>}</label><FormMessage message={message} success={success} /><FormButton type="submit" variant="lime" size="lg" className="w-full" disabled={isSubmitting}>{isSubmitting ? <><LoaderCircle className="size-4 animate-spin" />Sending…</> : "Send reset link"}</FormButton></FormControls></InputForm>;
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
  return <InputForm noValidate onSubmit={submit} className="space-y-5"><FormControls disabled={isSubmitting}><input type="hidden" {...register("token")} /><PasswordInput label="New password" autoComplete="new-password" placeholder="Enter a new password" error={errors.password?.message} registration={register("password")} /><PasswordInput label="Confirm new password" autoComplete="new-password" placeholder="Re-enter your new password" error={errors.passwordConfirmation?.message} registration={register("passwordConfirmation")} /><FormMessage message={message} /><FormButton type="submit" variant="lime" size="lg" className="w-full" disabled={isSubmitting || !token}>{isSubmitting ? <><LoaderCircle className="size-4 animate-spin" />Updating…</> : "Update password"}</FormButton></FormControls></InputForm>;
}
