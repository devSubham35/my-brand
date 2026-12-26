"use client";

import { FormButton, InputForm } from "@/components/ui/input-form";
import { ArrowRight, ShieldCheck, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";

import { adminSignIn } from "@/app/admin/access-actions";
import { AdminOtpInputs } from "@/components/admin/admin-otp-inputs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Props = {
  mode: "password" | "otp";
};

export function AdminLoginForm({ mode }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [challenge, setChallenge] = useState(false);
  const [digits, setDigits] = useState<string[]>(() => Array(6).fill(""));
  const code = digits.join("");
  const [deadline, setDeadline] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [resending, setResending] = useState(false);
  useEffect(() => {
    if (!deadline) return;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSeconds(remaining);
      if (!remaining) window.clearInterval(timer);
    };
    const timer = window.setInterval(tick, 500);
    return () => window.clearInterval(timer);
  }, [deadline]);

  function submit(resend = false) {
    if (pending || (resend && seconds > 0)) return;
    setResending(resend);
    toast.dismiss("admin-login-error");
    start(async () => {
      try {
        const result = await adminSignIn({
          mode, email, password: resend ? undefined : password || undefined, resend,
          code: challenge && !resend ? code : undefined,
        });
        if ("error" in result) {
          if (result.restart) {
            setChallenge(false);
            setPassword("");
            setDigits(Array(6).fill(""));
          }
          toast.error(result.error, { id: "admin-login-error", duration: 6000 });
          return;
        }
        if (result.step === "code") {
          setDigits(Array(6).fill(""));
          setPassword("");
          setVisible(false);
          setSeconds(result.seconds);
          setDeadline(Date.now() + result.seconds * 1000);
          setChallenge(true);
          if (resend && result.seconds === 120) toast.success("New code sent.");
          return;
        }
        setPassword("");
        toast.success("Signed in successfully.");
        router.replace("/admin/dashboard");
        router.refresh();
      } catch {
        toast.error("Couldn’t complete your request. Please try again.", { id: "admin-login-error" });
      }
    });
  }

  const inputClass = "h-12 rounded-[10px] bg-white pl-11 focus-visible:ring-2 focus-visible:ring-ring/20 dark:bg-white";
  const label = challenge ? "Verify and sign in"
    : mode === "otp" ? "Continue" : "Sign in";
  const waiting = resending ? "Sending…" : challenge ? "Verifying…" : "Checking password…";
  const countdown = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

  return (
    <InputForm className="mt-6" onSubmit={(event) => { event.preventDefault(); submit(); }}>
      <fieldset disabled={pending} aria-busy={pending} className="grid min-w-0 gap-5">
        {challenge ? (
          <div className="grid gap-3">
            <div className="flex items-center gap-3 rounded-lg bg-secondary/60 p-3">
              <ShieldCheck className="size-6 shrink-0 text-ring" aria-hidden="true" />
              <p role="status" className="text-sm leading-5 wrap-anywhere text-muted-foreground">
                Enter the code sent to <strong className="block text-primary">{email}</strong>
              </p>
            </div>
            <Label htmlFor="otp-0" id="otp-label" className="mt-1 font-bold">Verification code</Label>
            <AdminOtpInputs digits={digits} onChange={setDigits} autoFocus />
          </div>
        ) : (
          <>
            <div className="grid gap-2">
              <Label htmlFor="admin-email" className="font-bold text-primary">Email address</Label>
              <div className="relative">
                <Mail aria-hidden="true" className="pointer-events-none absolute left-4 top-4 size-4 text-muted-foreground" />
                <Input id="admin-email" name="email" required type="email" autoComplete="username" placeholder="Enter email address"
                  className={inputClass} value={email} onChange={(event) => setEmail(event.target.value)} />
              </div>
            </div>
            <div className="grid gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label htmlFor="admin-password" className="font-bold text-primary">Password</Label>
                <Link href="/admin/forgot-password" className="text-xs font-bold text-ring hover:underline">Forgot password?</Link>
              </div>
              <div className="relative">
                <LockKeyhole aria-hidden="true" className="pointer-events-none absolute left-4 top-4 size-4 text-muted-foreground" />
                <Input id="admin-password" name="password" required type={visible ? "text" : "password"}
                  autoComplete="current-password" placeholder="Enter your password" className={`${inputClass} pr-12`}
                  value={password} onChange={(event) => setPassword(event.target.value)} />
                <Button type="button" variant="ghost" size="icon" onClick={() => setVisible(!visible)}
                  className="absolute inset-y-0 right-1 my-auto size-10 rounded-md text-muted-foreground active:translate-y-0"
                  aria-label={visible ? "Hide password" : "Show password"}>
                  {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </Button>
              </div>
            </div>
          </>
        )}
        <FormButton type="submit" variant="lime" size="lg" disabled={pending || (challenge && code.length !== 6)} className="h-12 w-full rounded-[10px]">
          {pending ? <><LoaderCircle className="size-4 animate-spin" />{waiting}</> : <>{label}<ArrowRight className="size-4" /></>}
        </FormButton>
        {challenge && (
          <button type="button" disabled={pending || seconds > 0}
            className="justify-self-start cursor-pointer text-sm font-bold tabular-nums enabled:hover:underline disabled:cursor-default disabled:text-muted-foreground"
            onClick={() => submit(true)}>
            {seconds > 0 ? `Resend in ${countdown}` : "Resend code"}
          </button>
        )}
      </fieldset>
    </InputForm>
  );
}
