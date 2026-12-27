"use client";

import { useEffect, useState } from "react";
import { accountNotifications } from "@/server/customer/account-notifications";

export function useAccountNotifications(enabled: boolean, seen?: "orders" | "reviews") {
  const [dots, setDots] = useState({ orders: false, reviews: false });
  useEffect(() => {
    if (!enabled) return;
    let disposed = false;
    let checking = false;
    let visit = seen;
    async function refresh() {
      if (document.hidden || checking) return;
      checking = true;
      try {
        const next = await accountNotifications(visit);
        visit = undefined;
        if (!disposed) setDots(next);
      } catch {
        // Retry on the next foreground check.
      } finally {
        checking = false;
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      disposed = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [enabled, seen]);
  return {
    orders: enabled && seen !== "orders" && dots.orders,
    reviews: enabled && seen !== "reviews" && dots.reviews,
  };
}

export function NotificationDot() {
  return (
    <span className="absolute right-1.5 top-1.5 size-2.5 rounded-full bg-orange-600 ring-2 ring-white">
      <span className="sr-only">New</span>
    </span>
  );
}
