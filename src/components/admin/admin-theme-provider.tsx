"use client";

import { useEffect, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export function AdminThemeProvider({ children, fontVariableClass }: { children: ReactNode; fontVariableClass: string }) {
  useEffect(() => {
    document.body.classList.add("admin-theme", fontVariableClass);
    return () => document.body.classList.remove("admin-theme", fontVariableClass);
  }, [fontVariableClass]);

  return <div className={cn("admin-theme min-h-screen", fontVariableClass)}>{children}</div>;
}
