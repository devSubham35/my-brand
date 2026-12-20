"use client";

import { CircleAlert, CircleCheckBig, Info, LoaderCircle, TriangleAlert } from "lucide-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

export function Toaster(props: ToasterProps) {
  return (
    <Sonner
      position="bottom-right"
      offset={20}
      mobileOffset={12}
      gap={10}
      visibleToasts={4}
      duration={4500}
      expand
      closeButton
      icons={{
        success: <CircleCheckBig className="size-5" />,
        error: <CircleAlert className="size-5" />,
        warning: <TriangleAlert className="size-5" />,
        info: <Info className="size-5" />,
        loading: <LoaderCircle className="size-5 animate-spin" />,
      }}
      toastOptions={{
        classNames: {
          toast: "!min-h-16 !rounded-[1.25rem] !border !border-primary/15 !bg-background !px-4 !py-3.5 !font-sans !text-foreground !shadow-[0_18px_55px_rgba(24,61,43,0.18)]",
          title: "!pr-6 !text-sm !font-black !tracking-[-0.01em] !text-primary",
          description: "!mt-0.5 !pr-6 !text-xs !font-medium !leading-5 !text-muted-foreground",
          icon: "!mr-1 !size-8 !shrink-0 !rounded-full !bg-secondary !text-primary [&>svg]:!m-auto",
          success: "!border-l-4 !border-l-accent",
          error: "!border-l-4 !border-l-red-600",
          warning: "!border-l-4 !border-l-amber-500",
          info: "!border-l-4 !border-l-primary",
          actionButton: "!rounded-lg !bg-primary !px-3 !font-bold !text-primary-foreground hover:!bg-primary/90",
          cancelButton: "!rounded-full !bg-muted !px-3 !font-bold !text-foreground hover:!bg-muted/80",
          closeButton: "!left-auto !right-2 !top-2 !translate-x-0 !translate-y-0 !border-primary/10 !bg-background !text-primary !shadow-sm hover:!bg-secondary",
        },
      }}
      {...props}
    />
  );
}
