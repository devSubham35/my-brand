"use client";

import { useEffect } from "react";
import { toast } from "sonner";

export function ToastNotice({ error, saved }: { error?: string; saved?: string }) {
  useEffect(() => {
    if (error) toast.error(error, { id: `notice-error:${error}` });
    else if (saved) toast.success(saved, { id: `notice-saved:${saved}` });
  }, [error, saved]);

  return null;
}
