"use client";

import { Check, CircleAlert, Info, LoaderCircle, TriangleAlert } from "lucide-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

export function Toaster(props: ToasterProps) {
  return (
    <Sonner
      position="bottom-right"
      offset={20}
      mobileOffset={12}
      gap={10}
      visibleToasts={3}
      duration={3500}
      expand={false}
      closeButton
      icons={{
        success: <Check strokeWidth={3} className="size-5 rounded-full bg-green-700 p-0.5 text-white" />,
        error: <CircleAlert className="size-5 text-red-600" />,
        warning: <TriangleAlert className="size-5 text-amber-600" />,
        info: <Info className="size-5 text-blue-600" />,
        loading: <LoaderCircle className="size-5 animate-spin text-primary" />,
      }}
      toastOptions={{
        classNames: {
          toast: "!min-h-0 !w-[min(22rem,calc(100vw-1.5rem))] !rounded-lg !border !px-3.5 !py-3 !pr-10 !font-sans !text-foreground !shadow-sm",
          title: "!pr-0 !text-sm !font-bold !leading-5 !text-foreground",
          description: "!mt-0.5 !pr-0 !text-xs !font-normal !leading-5 !text-muted-foreground",
          icon: "!mr-2.5 !size-5 !shrink-0 [&>svg]:!m-0",
          success: "!border-green-200 !bg-green-50",
          error: "!border-red-300 !bg-red-50/95",
          warning: "!border-amber-300 !bg-amber-50/95",
          info: "!border-blue-300 !bg-blue-50/95",
          actionButton: "!rounded-md !bg-primary !px-3 !font-bold !text-primary-foreground hover:!bg-primary/90",
          cancelButton: "!rounded-md !bg-muted !px-3 !font-bold !text-foreground hover:!bg-muted/80",
          closeButton: "!left-auto !right-2 !top-1/2 !size-6 !translate-x-0 !-translate-y-1/2 !border-0 !bg-transparent !text-foreground/55 !shadow-none hover:!bg-black/5 hover:!text-foreground focus-visible:!ring-2 focus-visible:!ring-ring",
        },
      }}
      {...props}
    />
  );
}
