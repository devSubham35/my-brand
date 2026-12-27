"use client";

import { gsap } from "gsap";
import { ArrowRight, Headphones, Heart, LayoutGrid, Package, Star, UserRound, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { safeCustomerRedirect } from "@/lib/auth/safe-redirect";
import { BrandMark } from "@/components/brand/brand-mark";
import { NotificationDot, useAccountNotifications } from "@/components/account/account-notifications";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ForgotPasswordForm, LoginForm, SignupForm } from "./customer-auth-forms";
import { CustomerLogoutButton } from "./customer-logout-button";
import { WelcomeDialog } from "./welcome-dialog";

export type AuthView = "login" | "signup" | "forgot";
type DrawerProps = {
  view: AuthView | null;
  setView: (view: AuthView | null) => void;
  user?: { name: string; image?: string | null };
  refreshSession: () => void;
  openWishlist: () => void;
};

const screens = {
  login: ["Welcome", "back.", "Sign in to track orders and check out faster."],
  signup: ["Join the", "crew.", "Create your account to keep track of every order."],
  forgot: ["Reset", "password.", "Enter your email and we’ll send you a reset link."],
};

export function AccountDrawer({ view, setView, user, refreshSession, openWishlist }: DrawerProps) {
  const router = useRouter();
  const query = useSearchParams();
  const [greeting, setGreeting] = useState<"login" | "signup" | null>(null);
  const callback = query.get("welcome");
  const welcome = greeting ?? (user && (callback === "login" || callback === "signup") ? callback : null);
  const auth = query.get("auth");
  const linkedView = auth === "login" || auth === "signup" ? auth : null;
  const activeView = view ?? linkedView;
  const dots = useAccountNotifications(Boolean(user && activeView));
  const next = linkedView && query.has("next") ? safeCustomerRedirect(query.get("next")) : undefined;
  const oauthError = linkedView ? query.get("error") ?? query.get("oauthError") ?? undefined : undefined;

  useEffect(() => {
    if (user && linkedView) router.replace(next ?? "/account");
  }, [user, linkedView, next, router]);

  function close() {
    setView(null);
    if (!linkedView) return;
    const url = new URL(window.location.href);
    for (const key of ["auth", "next", "error", "oauthError"]) url.searchParams.delete(key);
    window.history.replaceState(null, "", url);
  }

  const name = user?.name.trim() || "Bro";
  const [failedPhoto, setFailedPhoto] = useState<string>();
  const photo = user?.image;
  const initials = name.split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
  function finish(kind?: "login" | "signup") {
    close();
    if (kind) setGreeting(kind);
    refreshSession();
    if (!user && next) router.replace(next);
    if (!user) router.refresh();
  }

  return (
    <>
    <Dialog open={activeView !== null} onOpenChange={open => open ? setView("login") : close()}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={user ? "Open account menu" : "Sign in"}
          className={user ? "size-10 rounded-full" : "size-11 lg:size-10 xl:size-11"}>
          {user ? (
            <span className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-accent text-sm font-extrabold text-primary">
              {photo && photo !== failedPhoto ? (
                <Image src={photo} alt="" width={32} height={32} unoptimized referrerPolicy="no-referrer"
                  className="size-full object-cover" onError={() => setFailedPhoto(photo)} />
              ) : initials}
            </span>
          ) : <UserRound className="size-5" />}
        </Button>
      </DialogTrigger>
      <DialogContent
        key={user ? "account" : "auth"}
        showCloseButton={false}
        className={user ? "account-panel account-shortcuts" : "account-panel"}
        data-lenis-prevent
      >
        <div className="flex items-center justify-between border-b border-primary/15 pb-5">
          <div className="rounded-xl bg-primary px-3 py-1.5">
            <BrandMark className="h-16" sizes="106px" />
          </div>
          <DialogClose aria-label="Close account" className="grid size-11 cursor-pointer place-items-center rounded-full border border-primary/25 hover:bg-secondary">
            <X className="size-5" />
          </DialogClose>
        </div>
        {user ? (
          <div className="account-options">
            <DialogTitle>Hey, {name.split(/\s+/)[0]}!</DialogTitle>
            <DialogDescription className="sr-only">Your account shortcuts</DialogDescription>
            <DialogClose asChild><Link href="/account"><LayoutGrid /> Overview <ArrowRight /></Link></DialogClose>
            <DialogClose asChild><Link className="relative" href="/account/orders"><Package /> My orders {dots.orders && <NotificationDot />}<ArrowRight /></Link></DialogClose>
            <DialogClose asChild><Link className="relative" href="/account/reviews"><Star /> Reviews {dots.reviews && <NotificationDot />}<ArrowRight /></Link></DialogClose>
            <DialogClose asChild><button onClick={openWishlist}><Heart /> Wishlist <ArrowRight /></button></DialogClose>
            <DialogClose asChild><Link href="/account/profile"><UserRound /> My profile <ArrowRight /></Link></DialogClose>
            <DialogClose asChild><Link href="/contact"><Headphones /> Help <ArrowRight /></Link></DialogClose>
            <div className="mt-6 rounded-full bg-primary"><CustomerLogoutButton onLogout={close} /></div>
          </div>
        ) : (
          <AuthScreens initialView={activeView ?? "login"} next={next} oauthError={oauthError} onAuthenticated={finish} />
        )}
      </DialogContent>
    </Dialog>
    {welcome && (
      <WelcomeDialog kind={welcome} name={user?.name} onDismiss={() => {
        setGreeting(null);
        if (callback) {
          const url = new URL(window.location.href);
          url.searchParams.delete("welcome");
          window.history.replaceState(null, "", url);
        }
      }} />
    )}
    </>
  );
}

function AuthScreens({ initialView, next, oauthError, onAuthenticated }: {
  initialView: AuthView;
  next?: string;
  oauthError?: string;
  onAuthenticated: (kind: "login" | "signup") => void;
}) {
  const [screen, setScreen] = useState(initialView);
  const content = useRef<HTMLDivElement>(null);
  const [title, accent, description] = screens[screen];

  useLayoutEffect(() => {
    const panel = content.current?.closest(".account-panel");
    if (!panel || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animation = gsap.from(panel, { xPercent: 100, duration: .42, ease: "power3.out", clearProps: "transform" });
    return () => { animation.revert(); };
  }, []);

  useLayoutEffect(() => {
    const root = content.current;
    if (!root) return;
    root.closest(".account-panel")?.scrollTo(0, 0);
    root.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animation = gsap.timeline().from(root.querySelectorAll("h2, [data-slot=dialog-description], button.w-full, fieldset > label, .auth-switch"), {
      y: 14, opacity: 0, duration: .3, stagger: .045, ease: "power2.out", clearProps: "transform,opacity",
    });
    return () => { animation.revert(); };
  }, [screen]);

  return (
    <div ref={content} className={screen === "login" ? "login-screen" : undefined}>
      <DialogTitle tabIndex={-1} className="outline-none">{title} <em>{accent}</em></DialogTitle>
      <DialogDescription className="mb-7 mt-3 text-sm leading-6 text-primary/80">{description}</DialogDescription>
      {screen === "login" && <LoginForm next={next} oauthError={oauthError} onAuthenticated={() => onAuthenticated("login")} onForgot={() => setScreen("forgot")} onSignup={() => setScreen("signup")} />}
      {screen === "signup" && <SignupForm onAuthenticated={() => onAuthenticated("signup")} />}
      {screen === "forgot" && <ForgotPasswordForm />}
      {screen !== "login" && (
        <div className="auth-switch">
          {screen === "signup" && "Already a member? "}<button onClick={() => setScreen("login")}>{screen === "signup" ? "Sign in" : "Back to sign in"}</button>
        </div>
      )}
    </div>
  );
}
