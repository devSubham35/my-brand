"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, LoaderCircle, LockKeyhole } from "lucide-react";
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

  return (
    <form noValidate onSubmit={submit} className="mt-8 space-y-5">
      <FormControls disabled={isSubmitting}>
      <div className="space-y-2">
        <Label htmlFor="admin-email" className="font-bold text-primary">Email</Label>
        <Input id="admin-email" type="email" autoComplete="username" placeholder="admin@example.com" aria-invalid={Boolean(errors.email)} className="h-12 rounded-xl bg-white px-4" {...register("email")} />
        {errors.email && <p className="text-xs font-bold text-red-700">{errors.email.message}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="admin-password" className="font-bold text-primary">Password</Label>
        <div className="relative">
          <Input id="admin-password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Enter your password" aria-invalid={Boolean(errors.password)} className="h-12 rounded-xl bg-white px-4 pr-12" {...register("password")} />
          <Button type="button" variant="ghost" size="icon" onClick={() => setShowPassword((value) => !value)} className="absolute right-2 top-1/2 size-9 -translate-y-1/2 text-primary/55" aria-label={showPassword ? "Hide password" : "Show password"}>
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </Button>
        </div>
        {errors.password && <p className="text-xs font-bold text-red-700">{errors.password.message}</p>}
      </div>
      <Button type="submit" variant="lime" size="lg" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? <><LoaderCircle className="size-4 animate-spin" />{switchAccount ? "Switching account…" : "Signing in…"}</> : <><LockKeyhole className="size-4" />{switchAccount ? "Switch and sign in" : "Sign in securely"}</>}
      </Button>
      </FormControls>
    </form>
  );
}
