"use client";

import {
  ArrowDownWideNarrow, ArrowUpNarrowWide, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
  Boxes, CircleCheck, CircleX, ClipboardList, Clock3, CreditCard, KeyRound, LayoutGrid, LogIn,
  Mail, MailCheck, MailQuestion, Package, PackageCheck, PackageX, RefreshCw, RotateCcw,
  Settings, ShieldCheck, TimerOff, ToggleLeft, ToggleRight, Truck, Undo2,
} from "lucide-react";
import Link, { useLinkStatus } from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";

import { AdminCombobox } from "@/components/admin/admin-combobox";
import { OrderDateFilter } from "@/components/admin/order-date-filter";
import { GoogleIcon } from "@/components/common/google-icon";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { adminPageSize, adminPageSizes, listPageSize, filterValue, listSearch, orderDateRange, type FilterField } from "@/lib/admin-list";

const paymentIcons: Record<string, ReactNode> = {
  all: <CreditCard className="size-4 text-current" aria-hidden />,
  pending: <Clock3 className="size-4 text-amber-700" aria-hidden />,
  paid: <CircleCheck className="size-4 text-emerald-700" aria-hidden />,
  failed: <CircleX className="size-4 text-red-600" aria-hidden />,
  refunded: <Undo2 className="size-4 text-indigo-700" aria-hidden />,
};

const filterIcons: Record<NonNullable<FilterField["iconSet"]>, Record<string, ReactNode>> = {
  payment: paymentIcons,
  method: {
    all: <LogIn className="size-4 text-current" aria-hidden />,
    credential: <KeyRound className="size-4 text-amber-700" aria-hidden />,
    google: <GoogleIcon className="size-4 shrink-0" />,
  },
  verification: {
    all: <Mail className="size-4 text-current" aria-hidden />,
    verified: <MailCheck className="size-4 text-emerald-700" aria-hidden />,
    unverified: <MailQuestion className="size-4 text-amber-700" aria-hidden />,
  },
  product: {
    all: <Package className="size-4 text-current" aria-hidden />,
    in_stock: <PackageCheck className="size-4 text-emerald-700" aria-hidden />,
    out_of_stock: <PackageX className="size-4 text-red-600" aria-hidden />,
    active: <ToggleRight className="size-4 text-emerald-700" aria-hidden />,
    inactive: <ToggleLeft className="size-4 text-slate-600" aria-hidden />,
  },
  refund: {
    all: <Undo2 className="size-4 text-current" aria-hidden />,
    pending: paymentIcons.pending,
    processed: paymentIcons.paid,
    failed: paymentIcons.failed,
  },
  category: {
    all: <LayoutGrid className="size-4 text-current" aria-hidden />,
    admin: <ShieldCheck className="size-4 text-indigo-700" aria-hidden />,
    product: <Package className="size-4 text-violet-700" aria-hidden />,
    inventory: <Boxes className="size-4 text-amber-700" aria-hidden />,
    order: <ClipboardList className="size-4 text-sky-700" aria-hidden />,
    payment: <CreditCard className="size-4 text-emerald-700" aria-hidden />,
    refund: paymentIcons.refunded,
    settings: <Settings className="size-4 text-stone-600" aria-hidden />,
  },
  order: {
    all: <ClipboardList className="size-4 text-current" aria-hidden />,
    pending_payment: paymentIcons.pending,
    confirmed: <CircleCheck className="size-4 text-blue-700" aria-hidden />,
    processing: <RefreshCw className="size-4 text-orange-700" aria-hidden />,
    packed: <Package className="size-4 text-violet-700" aria-hidden />,
    shipped: <Truck className="size-4 text-cyan-700" aria-hidden />,
    delivered: <PackageCheck className="size-4 text-emerald-700" aria-hidden />,
    cancelled: paymentIcons.failed,
    expired: <TimerOff className="size-4 text-stone-600" aria-hidden />,
  },
  sort: {
    newest: <ArrowDownWideNarrow className="size-4 text-current" aria-hidden />,
    oldest: <ArrowUpNarrowWide className="size-4 text-current" aria-hidden />,
  },
};

export function ListFilters({ label, placeholder, fields = [], action, dateRange = false, quickTabs }: {
  quickTabs?: { title: string; field: string; values: string[] };
  dateRange?: boolean;
  label: string;
  placeholder: string;
  fields?: FilterField[];
  action?: ReactNode;
}) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const appliedSearch = listSearch(params.get("q"));
  const tabField = fields.find(field => field.name === quickTabs?.field);
  const applied = Object.fromEntries(fields.map(field => [field.name, filterValue(field, params.get(field.name))]));
  const range = dateRange ? orderDateRange(params.get("from"), params.get("to")) : undefined;
  const [search, setSearch] = useState(appliedSearch);
  const [debouncing, setDebouncing] = useState(false);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const selection: Record<string, string> = { ...applied, ...range, ...draft };
  const changed = search.trim() !== appliedSearch || fields.some(({ name }) => selection[name] !== applied[name]);
  const active = !!range || params.has("column") || !!appliedSearch || fields.some(field => applied[field.name] !== field.options[0][0]);

  useEffect(() => {
    function restore() {
      clearTimeout(timer.current);
      setDebouncing(false);
      setSearch(listSearch(new URLSearchParams(window.location.search).get("q")));
      setDraft({});
    }
    window.addEventListener("popstate", restore);
    return () => {
      clearTimeout(timer.current);
      window.removeEventListener("popstate", restore);
    };
  }, []);

  function navigate(text: string, selection: Record<string, string>, reset = false) {
    clearTimeout(timer.current);
    setDebouncing(false);
    const next = new URLSearchParams();
    const size = listPageSize(params.get("pageSize"));
    if (size !== adminPageSize) next.set("pageSize", String(size));
    const column = params.get("column");
    if (!reset && column && selection.sort === applied.sort) next.set("column", column);
    if (text.trim()) next.set("q", text.trim());
    if (dateRange && selection.from && selection.to) {
      next.set("from", selection.from);
      next.set("to", selection.to);
    }
    for (const { name, options } of fields) {
      if (selection[name] && selection[name] !== options[0][0]) next.set(name, selection[name]);
    }
    start(() => router.replace(next.size ? `${path}?${next}` : path, { scroll: false }));
  }

  function updateSearch(value: string) {
    setSearch(value);
    clearTimeout(timer.current);
    const waiting = value.trim() !== appliedSearch || pending;
    setDebouncing(waiting);
    if (waiting) {
      timer.current = setTimeout(() => navigate(value, selection), 400);
    }
  }

  function updateField(name: string, value: string) {
    setDraft(prev => ({ ...prev, [name]: value }));
    navigate(search, { ...selection, [name]: value });
  }

  const filters = (
    <div className="mb-5 flex flex-wrap items-end gap-3 rounded-2xl bg-white p-4 shadow-sm">
      <form aria-label={label} aria-busy={pending || debouncing} className="contents"
        onSubmit={event => {
          event.preventDefault();
          if (search.trim() !== appliedSearch) navigate(search, selection);
        }}>
        <div className="grid w-full gap-2 sm:w-[clamp(15rem,40%,20rem)] xl:w-1/4 xl:min-w-60">
          <Label htmlFor="list-search">{label}</Label>
          <Input type="search" id="list-search" name="q" className="h-11" maxLength={120} placeholder={placeholder}
            value={search} onChange={event => updateSearch(event.target.value)} />
        </div>
        {fields.map(({ name, label, options, iconSet }) => (
          <AdminCombobox
            key={name}
            name={name}
            label={label}
            className="grid w-full min-w-0 gap-2 space-y-0 sm:w-56"
            options={options.map(([value, title]) => ({
              value, label: title, icon: iconSet ? filterIcons[iconSet][value] : undefined,
            }))}
            value={selection[name]}
            onValueChange={value => updateField(name, value)}
          />
        ))}
        {dateRange && <OrderDateFilter from={selection.from} to={selection.to}
          onChange={(from, to) => {
            setDraft(prev => ({ ...prev, from, to }));
            navigate(search, { ...selection, from, to });
          }} />}
        <Button type="button" variant="lime"
          className="w-full shrink-0 whitespace-nowrap px-4 disabled:bg-stone-100 disabled:text-muted-foreground disabled:opacity-100 disabled:shadow-none disabled:ring-1 disabled:ring-inset disabled:ring-border sm:w-auto"
          disabled={!active && !changed && !pending}
          onClick={() => {
            setSearch("");
            setDraft(Object.fromEntries(fields.map(field => [field.name, field.options[0][0]])));
            navigate("", {}, true);
          }}>
          <RotateCcw className="size-4" />Reset filters
        </Button>
      </form>
      {action && <div className="w-full sm:ml-auto sm:w-auto">{action}</div>}
    </div>
  );
  if (!quickTabs || !tabField) return filters;

  return <>
    <PageHeader title={quickTabs.title} action={
      <div role="group" aria-label={`Quick filter by ${tabField.label.toLowerCase()}`} aria-busy={pending}
        className="flex max-w-full gap-1 overflow-x-auto rounded-xl border bg-white p-1 shadow-xs sm:max-w-[65vw]">
        {quickTabs.values.map(value => (
          <button key={value} type="button" aria-pressed={selection[tabField.name] === value}
            onClick={() => updateField(tabField.name, value)}
            className="flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-xs font-bold hover:bg-orange-50 focus-visible:outline-2 focus-visible:-outline-offset-2 aria-pressed:bg-primary aria-pressed:text-white aria-pressed:[&_svg]:text-orange-300">
            {tabField.iconSet && filterIcons[tabField.iconSet][value]}
            {value === "all" ? "All" : tabField.options.find(([key]) => key === value)?.[1] ?? value}
          </button>
        ))}
      </div>
    } />
    {filters}
  </>;
}

export function ListPagination({ page, pageSize, total, view }: { page: number; pageSize: number; total: number; view?: string }) {
  const path = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const [pending, start] = useTransition();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);

  function href(number: number, size = pageSize) {
    const next = new URLSearchParams(params);
    if (view) next.set("view", view);
    for (const key of ["saved", "error", "edit", "create", "page", "pageSize"]) next.delete(key);
    if (size !== adminPageSize) next.set("pageSize", String(size));
    if (number > 1) next.set("page", String(number));
    return next.size ? `${path}?${next}` : path;
  }

  function control(label: string, target: number, Icon: typeof ChevronLeft) {
    const disabled = pending || target < 1 || target > pages || target === page;
    const className = "size-9 border border-border bg-white shadow-none hover:border-primary/25 hover:bg-secondary/50 disabled:bg-muted/40 disabled:opacity-40";
    return disabled ? (
      <Button type="button" variant="outline" size="icon" disabled aria-label={label} className={className}>
        <Icon className="size-4" />
      </Button>
    ) : (
      <Button asChild variant="outline" size="icon" className={className}>
        <Link href={href(target)} scroll={false} aria-label={label}><Icon className="size-4" /><AdminLinkProgress /></Link>
      </Button>
    );
  }

  return (
    <nav aria-label="Pagination" aria-busy={pending}
      className="admin-pagination @container shrink-0 rounded-b-[12px] border border-t-0 border-border bg-white px-3 py-2.5 text-sm shadow-sm sm:px-5">
      <div className="flex flex-col items-center gap-3 @2xl:flex-row @2xl:justify-between">
        <div className="flex w-full flex-wrap items-center justify-between gap-2 @2xl:w-auto @2xl:justify-start @2xl:gap-5">
          <div className="flex items-center gap-2">
            <Label htmlFor="rows-per-page" className="text-xs @sm:text-sm">Rows per page</Label>
            <Select value={String(pageSize)} disabled={pending}
              onValueChange={value => start(() => router.replace(href(1, Number(value)), { scroll: false }))}>
              <SelectTrigger id="rows-per-page" className="w-[4.5rem] bg-white font-medium tabular-nums shadow-none">
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" side="top" align="start" className="min-w-[var(--radix-select-trigger-width)]">
                {adminPageSizes.map(size => <SelectItem key={size} value={String(size)}>{size}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <span aria-live="polite" className="text-xs whitespace-nowrap text-muted-foreground tabular-nums @sm:text-sm @2xl:border-l @2xl:pl-5">
            {total ? <><strong className="text-primary">{first}&ndash;{last}</strong> of <strong className="text-primary">{total}</strong></> : "No results"}
          </span>
        </div>
        {page > pages ? <Link className="font-bold underline" href={href(1)}>Return to first page<AdminLinkProgress /></Link> :
          <div className="flex items-center gap-1 @sm:gap-2">
            {control("First page", 1, ChevronsLeft)}
            {control("Previous page", page - 1, ChevronLeft)}
            <span className="px-1 text-xs whitespace-nowrap text-muted-foreground tabular-nums @sm:px-3 @sm:text-sm">
              Page <strong className="text-primary">{page}</strong> of <strong className="text-primary">{pages}</strong>
            </span>
            {control("Next page", page + 1, ChevronRight)}
            {control("Last page", pages, ChevronsRight)}
          </div>}
      </div>
    </nav>
  );
}

export function AdminLinkProgress() {
  const { pending } = useLinkStatus();
  return pending ? <span hidden data-link-loading /> : null;
}
