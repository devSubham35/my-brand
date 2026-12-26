"use client";

import { Check, ChevronsUpDown } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export type AdminComboboxOption = {
  icon?: ReactNode;
  disabled?: boolean;
  value: string;
  label: string;
};

type AdminComboboxProps = {
  name: string;
  label: string;
  options?: readonly AdminComboboxOption[];
  searchOptions?: (query: string) => Promise<AdminComboboxOption[]>;
  value?: string;
  defaultValue?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  description?: string;
  required?: boolean;
  onValueChange?: (value: string, option: AdminComboboxOption) => void;
  className?: string;
  labelClassName?: string;
};

export function AdminCombobox({
  name,
  label,
  options = [],
  searchOptions,
  value: controlledValue,
  defaultValue = "",
  placeholder = "Select an option",
  searchPlaceholder = "Search options…",
  emptyMessage = "No option found.",
  description,
  required = false,
  onValueChange,
  className,
  labelClassName,
}: AdminComboboxProps) {
  const id = useId();
  const descriptionId = description ? `${id}-description` : undefined;
  const errorId = `${id}-error`;
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [localValue, setLocalValue] = useState(defaultValue);
  const value = controlledValue ?? localValue;
  const [invalid, setInvalid] = useState(false);
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<AdminComboboxOption[]>([]);
  const [chosen, setChosen] = useState<AdminComboboxOption>();
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const selected = chosen?.value === value ? chosen : options.find((option) => option.value === value);

  useEffect(() => {
    if (!open || !searchOptions) return;
    let current = true;
    const timer = setTimeout(async () => {
      try {
        const matches = await searchOptions(search.trim());
        if (current) setResults(matches);
      } catch {
        if (current) setFailed(true);
      } finally {
        if (current) setLoading(false);
      }
    }, search ? 400 : 0);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [open, search, searchOptions]);

  useEffect(() => {
    const form = containerRef.current?.closest("form");
    if (!form || !required) return;
    const validate = (event: SubmitEvent) => {
      if (value) return;
      event.preventDefault();
      setInvalid(true);
      containerRef.current?.querySelector<HTMLButtonElement>("[role='combobox']")?.focus();
    };
    form.addEventListener("submit", validate);
    return () => form.removeEventListener("submit", validate);
  }, [required, value]);

  return (
    <div ref={containerRef} className={cn("space-y-2", className)}>
      <Label htmlFor={id} className={cn("text-primary", labelClassName)}>
        {label}{required && <span aria-hidden="true" className="text-red-700"> *</span>}
      </Label>
      <input type="hidden" name={name} value={value} />
      <Popover open={open} onOpenChange={next => {
        setOpen(next);
        setSearch("");
        setFailed(false);
        setLoading(next && !!searchOptions);
      }}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-controls={`${id}-listbox`}
            aria-describedby={[descriptionId, invalid ? errorId : undefined].filter(Boolean).join(" ") || undefined}
            aria-required={required}
            aria-invalid={invalid}
            className="h-11 w-full min-w-0 justify-between rounded-lg border border-input bg-transparent px-3 font-medium shadow-xs hover:bg-transparent focus-visible:border-ring focus-visible:ring-0 aria-invalid:border-red-700 aria-invalid:ring-2 aria-invalid:ring-red-700/20 dark:bg-input/30"
          >
            <span className={cn("flex min-w-0 items-center gap-2", !selected && "text-muted-foreground")}>
              {selected?.icon}
              <span className="truncate">{selected?.label ?? placeholder}</span>
            </span>
            <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[var(--radix-popover-trigger-width)] overflow-hidden rounded-[10px] border-primary/15 bg-white p-0 shadow-lg shadow-black/10" align="start" sideOffset={6}>
          <Command className="rounded-none bg-white" shouldFilter={false} label={label} tabIndex={searchOptions ? undefined : 0}>
            {searchOptions && <CommandInput aria-label={`Search ${label.toLowerCase()} options`} placeholder={searchPlaceholder}
              value={search} maxLength={120} onValueChange={next => {
                setSearch(next);
                setLoading(true);
                setFailed(false);
              }} />}
            <CommandList id={`${id}-listbox`} className="overscroll-contain">
              <CommandEmpty>{loading ? "Searching..." : failed ? "Search failed. Please try again." : emptyMessage}</CommandEmpty>
              <CommandGroup className="p-1.5 [&_[cmdk-group-items]]:space-y-1">
                {!loading && !failed && (searchOptions ? results : options).map((option) => (
                  <CommandItem
                    key={option.value}
                    disabled={option.disabled}
                    value={`${option.label} ${option.value}`}
                    className={cn(
                      "min-h-9 justify-between rounded-[6px] px-3 py-2 transition-colors duration-150 data-[selected=true]:bg-stone-100 data-[selected=true]:text-primary",
                      value === option.value && "bg-orange-50 font-medium text-orange-900 data-[selected=true]:bg-orange-100 data-[selected=true]:text-orange-900",
                    )}
                    onSelect={() => {
                      if (searchOptions) setChosen(option);
                      if (controlledValue === undefined) setLocalValue(option.value);
                      setInvalid(false);
                      setOpen(false);
                      onValueChange?.(option.value, option);
                    }}
                  >
                    <span className="flex min-w-0 items-center gap-2 wrap-anywhere">{option.icon}{option.label}</span>
                    {value === option.value && <Check aria-hidden className="size-4 text-orange-700" strokeWidth={2.5} />}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {invalid && <p id={errorId} role="alert" className="text-xs font-bold text-red-700">Select {label.toLowerCase()}.</p>}
      {description && <p id={descriptionId} className="text-xs leading-5 text-muted-foreground">{description}</p>}
    </div>
  );
}
