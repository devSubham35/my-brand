"use client";

import { useSearchParams } from "next/navigation";
import { productListHref } from "@/lib/admin-list";
import { Plus } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export function AddProductButton() {
  const params = useSearchParams();
  return (
    <Button asChild variant="lime">
      <Link href={productListHref(params, { create: "1" })}><Plus className="size-4" />Add product</Link>
    </Button>
  );
}
