"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, LoaderCircle, LockKeyhole, Mail, ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { FormControls } from "@/components/ui/form-controls";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth/client";

const adminLoginSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(8, "Password must contain at least 8 characters."),
});

type AdminLoginInput = z.infer<typeof adminLoginSchema>;

export function AdminLoginForm({
  switchAccount = false,
  defaultEmail = "",
}: {
  switchAccount?: boolean;
  defaultEmail?: string;
}) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<AdminLoginInput>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: { email: defaultEmail, password: "" },
  });

  const submit = handleSubmit(async ({ email, password }) => {
    try {
      if (switchAccount) await authClient.signOut();
      const result = await authClient.signIn.email({ email, password });
      if (result.error) {
        toast.error("Invalid email or password.");
        return;
      }
      toast.success("Signed in successfully.");
      router.replace("/admin/dashboard");
      router.refresh();
    } catch {
      toast.error("Sign in could not be completed. Please try again.");
    }
  });

  const inputClass = "h-12 rounded-[10px] bg-white pl-11 focus-visible:ring-2 focus-visible:ring-ring/20 dark:bg-white";

  return (
    <form noValidate onSubmit={submit} className="mt-7 grid gap-5">
      <FormControls disabled={isSubmitting}>
        <div className="grid gap-2">
          <Label htmlFor="admin-email" className="font-bold text-primary">Email address</Label>
          <div className="relative">
            <Mail aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="admin-email" type="email" autoComplete="username" placeholder="admin@example.com"
              aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "email-error" : undefined}
              className={inputClass} {...register("email")}
            />
          </div>
          {errors.email && <p id="email-error" role="alert" className="text-xs font-semibold text-destructive">{errors.email.message}</p>}
        </div>
        <div className="grid gap-2">
          <Label htmlFor="admin-password" className="font-bold text-primary">Password</Label>
          <div className="relative">
            <LockKeyhole aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="admin-password" type={showPassword ? "text" : "password"} autoComplete="current-password"
              placeholder="Enter your password" aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "password-error" : undefined}
              className={`${inputClass} pr-12`} {...register("password")}
            />
            <Button type="button" variant="ghost" size="icon" onClick={() => setShowPassword((value) => !value)}
              className="absolute inset-y-0 right-1 z-10 my-auto size-10 rounded-md text-muted-foreground active:translate-y-0"
              aria-label={showPassword ? "Hide password" : "Show password"}>
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </Button>
          </div>
          {errors.password && <p id="password-error" role="alert" className="text-xs font-semibold text-destructive">{errors.password.message}</p>}
        </div>
        <Button type="submit" variant="lime" size="lg" className="mt-1 h-12 w-full rounded-[10px]" disabled={isSubmitting}>
          {isSubmitting ? (
            <><LoaderCircle className="size-4 animate-spin" />{switchAccount ? "Switching account…" : "Signing in…"}</>
          ) : (
            <>{switchAccount ? "Switch and sign in" : "Sign in"}<ArrowRight className="size-4" /></>
          )}
        </Button>
      </FormControls>
    </form>
  );
}
