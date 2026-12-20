"use client";

import { Check, ChevronsUpDown } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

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
  value: string;
  label: string;
};

type AdminComboboxProps = {
  name: string;
  label: string;
  options: readonly AdminComboboxOption[];
  defaultValue?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  description?: string;
  required?: boolean;
  onValueChange?: (value: string) => void;
  className?: string;
  labelClassName?: string;
};

export function AdminCombobox({
  name,
  label,
  options,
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
  const [value, setValue] = useState(defaultValue);
  const [invalid, setInvalid] = useState(false);
  const selected = options.find((option) => option.value === value);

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
      <Label htmlFor={id} className={cn("font-bold text-primary", labelClassName)}>
        {label}{required && <span aria-hidden="true" className="text-red-700"> *</span>}
      </Label>
      <input type="hidden" name={name} value={value} />
      <Popover open={open} onOpenChange={setOpen}>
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
            className="h-11 w-full justify-between rounded-lg border-primary/15 bg-white px-3 font-medium shadow-none hover:bg-white aria-invalid:border-red-700 aria-invalid:ring-2 aria-invalid:ring-red-700/20"
          >
            <span className={cn("truncate", !selected && "text-muted-foreground")}>
              {selected?.label ?? placeholder}
            </span>
            <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
          <Command>
            <CommandInput aria-label={`Search ${label.toLowerCase()} options`} placeholder={searchPlaceholder} />
            <CommandList id={`${id}-listbox`}>
              <CommandEmpty>{emptyMessage}</CommandEmpty>
              <CommandGroup>
                {options.map((option) => (
                  <CommandItem
                    key={option.value}
                    value={`${option.label} ${option.value}`}
                    className={cn(
                      "data-[selected=true]:bg-primary/8 data-[selected=true]:text-primary",
                      value === option.value && "bg-accent text-accent-foreground data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground",
                    )}
                    onSelect={() => {
                      setValue(option.value);
                      setInvalid(false);
                      setOpen(false);
                      onValueChange?.(option.value);
                    }}
                  >
                    <Check className={cn("size-4", value === option.value ? "opacity-100" : "opacity-0")} />
                    {option.label}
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
