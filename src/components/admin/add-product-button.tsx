import { Plus } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export function AddProductButton() {
  return (
    <Button asChild variant="lime">
      <Link href="/admin/products?create=1"><Plus className="size-4" />Add product</Link>
    </Button>
  );
}
