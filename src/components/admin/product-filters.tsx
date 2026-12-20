"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw } from "lucide-react";

import { AdminCombobox } from "@/components/admin/admin-combobox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const productStatusOptions = [
  { value: "all", label: "All" },
  { value: "in_stock", label: "In Stock" },
  { value: "out_of_stock", label: "Out of stock" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
] as const;

export function ProductFilters({ initialSearch, initialStatus }: { initialSearch: string; initialStatus: string }) {
  const router = useRouter();
  const [search, setSearch] = useState(initialSearch);
  const [status, setStatus] = useState(initialStatus);
  const [pending, startTransition] = useTransition();
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasActiveFilters = search.trim().length > 0 || status !== "all";

  useEffect(() => () => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
  }, []);

  const applyFilters = (nextSearch: string, nextStatus: string) => {
    const parameters = new URLSearchParams();
    const normalizedSearch = nextSearch.trim();
    if (normalizedSearch) parameters.set("q", normalizedSearch);
    if (nextStatus !== "all") parameters.set("status", nextStatus);
    const query = parameters.toString();
    startTransition(() => router.replace(`/admin/products${query ? `?${query}` : ""}`, { scroll: false }));
  };

  const updateSearch = (nextSearch: string) => {
    setSearch(nextSearch);
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => applyFilters(nextSearch, status), 400);
  };

  const updateStatus = (nextStatus: string) => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    setStatus(nextStatus);
    applyFilters(search, nextStatus);
  };

  const resetFilters = () => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    setSearch("");
    setStatus("all");
    applyFilters("", "all");
  };

  return (
    <>
      {pending && (
        <div className="admin-top-progress fixed inset-x-0 top-0 z-[100] h-1 overflow-hidden bg-primary/10" role="progressbar" aria-label="Updating products" />
      )}
      <section aria-label="Product filters" aria-busy={pending} className="mb-5 flex flex-col items-end gap-3 rounded-2xl bg-white p-4 shadow-sm sm:flex-row">
        <div className="w-full space-y-2 sm:w-1/4">
          <Label htmlFor="product-search">Search products</Label>
          <Input
            id="product-search"
            type="search"
            value={search}
            onChange={(event) => updateSearch(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              if (debounceTimer.current) clearTimeout(debounceTimer.current);
              applyFilters(search, status);
            }}
            className="h-11 rounded-md bg-white"
            placeholder="Name, slug or SKU"
          />
        </div>
        <AdminCombobox
          key={status}
          name="status"
          label="Product status"
          className="w-full sm:w-56 sm:shrink-0"
          defaultValue={status}
          onValueChange={updateStatus}
          options={productStatusOptions}
        />
        <Button type="button" variant="outline" className="h-11 rounded-md shadow-none" disabled={!hasActiveFilters || pending} onClick={resetFilters}>
          <RotateCcw className="size-4" />
          Reset filters
        </Button>
      </section>
    </>
  );
}
