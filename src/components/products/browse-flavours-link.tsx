import { ArrowRight } from "lucide-react";
import Link from "next/link";

type BrowseFlavoursLinkProps = {
  prompt: string;
  label: string;
  closeDrawer: () => void;
};

export function BrowseFlavoursLink({ prompt, label, closeDrawer }: BrowseFlavoursLinkProps) {
  return (
    <Link
      href="/products"
      onClick={closeDrawer}
      className="group flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl border border-dashed border-orange-300 bg-orange-50 px-4 py-3 text-sm text-primary transition-colors hover:border-orange-500 hover:bg-orange-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <span className="font-medium">{prompt}</span>
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-bold text-orange-800">
        {label}
        <ArrowRight aria-hidden="true" className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}
