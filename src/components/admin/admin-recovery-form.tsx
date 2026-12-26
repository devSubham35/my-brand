"use client";

import { FormButton, InputForm } from "@/components/ui/input-form";
import { ArrowRight, CircleAlert, CircleCheck, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { toast } from "sonner";

import { requestAdminReset, resetAdminPassword, verifyAdminResetCode } from "@/app/admin/recovery-actions";
import { AdminOtpInputs } from "@/components/admin/admin-otp-inputs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const fieldClass = "h-12 rounded-[10px] bg-white pl-11 focus-visible:ring-2 focus-visible:ring-ring/20 dark:bg-white";

export function NewPassword({ confirm = false }: { confirm?: boolean }) {
  const name = confirm ? "passwordConfirmation" : "password";
  const label = confirm ? "Confirm new password" : "New password";
  const [visible, setVisible] = useState(false);
  return (
    <div className="grid gap-2">
      <Label className="font-bold" htmlFor={name}>{label}</Label>
      <div className="relative">
        <LockKeyhole className="pointer-events-none absolute left-4 top-4 size-4 text-muted-foreground" aria-hidden="true" />
        <Input id={name} name={name} required autoComplete="new-password"
          placeholder={label} type={visible ? "text" : "password"} className={`${fieldClass} pr-12`} />
        <Button type="button" variant="ghost" size="icon" onClick={() => setVisible(!visible)}
          className="absolute inset-y-0 right-1 my-auto size-10 rounded-md text-muted-foreground active:translate-y-0"
          aria-label={`${visible ? "Hide" : "Show"} ${confirm ? "password confirmation" : "new password"}`}>
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </Button>
      </div>
    </div>
  );
}

const recoveryKey = "admin-reset";
const subscribe = () => () => {};
const readRequest = () => sessionStorage.getItem(recoveryKey);

export function AdminResetForm() {
  const router = useRouter();
  const stored = useSyncExternalStore(subscribe, readRequest, () => undefined);
  useEffect(() => {
    if (stored === null) router.replace("/admin/forgot-password");
  }, [router, stored]);
  if (!stored) return null;
  const { email, resendAt } = JSON.parse(stored);
  return <AdminRecoveryForm email={email} resendAt={resendAt} />;
}

export function AdminRecoveryForm({ email, resendAt = 0 }: { email?: string; resendAt?: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(email ? "If your email has admin access, check your inbox for a six-digit code." : "");
  const [digits, setDigits] = useState<string[]>(() => Array(6).fill(""));
  const [verified, setVerified] = useState(false);
  const code = digits.join("");

  const [seconds, setSeconds] = useState(() => Math.max(0, Math.ceil((resendAt - Date.now()) / 1000)));
  const [resending, setResending] = useState(false);
  useEffect(() => {
    if (!seconds) return;
    const timer = window.setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [seconds]);

  function submit(form?: FormData) {
    if (pending || (!form && seconds)) return;
    setResending(!form);
    setError("");
    setSuccess("");
    start(async () => {
      try {
        if (email && form) {
          if (!verified) {
            const result = await verifyAdminResetCode(email, code);
            if (result.error) return setError(result.error);
            setVerified(true);
            setSuccess("Code verified. Set your new password below.");
            return;
          }
          form.set("email", email);
          form.set("otp", code);
          const result = await resetAdminPassword(form);
          if (result.invalidCode) {
            setVerified(false);
            setDigits(Array(6).fill(""));
          }
          if (result.error) return setError(result.error);
          sessionStorage.removeItem(recoveryKey);
          toast.success("Password updated. Sign in with your new password.");
          router.replace("/admin/login");
          return;
        }
        const address = email ?? String(form?.get("email")).trim();
        const result = await requestAdminReset(address);
        if (result.error) return setError(result.error);
        const delay = result.seconds ?? 120;
        sessionStorage.setItem(recoveryKey, JSON.stringify({ email: address, resendAt: Date.now() + delay * 1000 }));
        if (!email) router.replace("/admin/reset-password");
        else setSuccess("If your email has admin access, check your inbox for the latest code.");
        setSeconds(delay);
        setDigits(Array(6).fill(""));
      } catch {
        setError("Couldn’t complete the request. Please try again.");
      }
    });
  }

  return (
    <>
      {(error || success) && (
        <div role={error ? "alert" : "status"}
          className={`mt-4 flex items-center gap-3 rounded-[10px] px-3.5 py-3 text-sm font-semibold leading-5 ${error
            ? "border border-red-200 bg-red-50 text-red-800"
            : "bg-[#08764f] text-white shadow-sm"}`}>
          {error ? <CircleAlert aria-hidden className="size-5 shrink-0" />
            : <CircleCheck aria-hidden className="size-5 shrink-0" />}
          {error || success}
        </div>
      )}
      <InputForm className="mt-5" onChange={() => setError("")} onSubmit={(event) => { event.preventDefault(); submit(new FormData(event.currentTarget)); }}>
        <fieldset disabled={pending} aria-busy={pending} className="grid min-w-0 gap-5">
          {verified ? (
            <>
              <NewPassword />
              <NewPassword confirm />
            </>
          ) : email ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="font-semibold wrap-anywhere">{email}</span>
                {!pending && <Link className="font-bold text-ring hover:underline" href="/admin/forgot-password">Change email</Link>}
              </div>
              <div className="grid gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label htmlFor="otp-0" id="otp-label" className="font-bold">Reset code</Label>
                  <button type="button" disabled={seconds > 0} onClick={() => submit()}
                    className="cursor-pointer text-xs font-bold text-ring tabular-nums enabled:hover:underline disabled:cursor-default disabled:text-muted-foreground">
                    {resending && pending ? "Sending…" : seconds ? `Resend in ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}` : "Resend code"}
                  </button>
                </div>
                <AdminOtpInputs digits={digits} invalid={!!error && !resending} onChange={(next) => { setDigits(next); setError(""); }} />
              </div>
            </>
          ) : (
            <div className="grid gap-2">
              <Label className="font-bold" htmlFor="email">Email address</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-4 top-4 size-4 text-muted-foreground" aria-hidden="true" />
                <Input name="email" id="email" className={fieldClass} required type="email" autoComplete="email" placeholder="Enter email address" />
              </div>
            </div>
          )}
          <FormButton type="submit" variant="lime" size="lg" disabled={pending || (!!email && code.length !== 6)} className="h-12 w-full rounded-[10px]">
            {pending && !resending ? (
              <><LoaderCircle className="size-4 animate-spin" />{verified ? "Resetting…" : email ? "Verifying…" : "Sending…"}</>
            ) : (
              <>{verified ? "Reset password" : email ? "Verify code" : "Send reset code"}<ArrowRight className="size-4" /></>
            )}
          </FormButton>
        </fieldset>
      </InputForm>
    </>
  );
}
