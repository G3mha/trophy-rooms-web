"use client";

import * as React from "react";
import { ChevronDown, Search } from "lucide-react";

import { cn } from "@/lib/utils";

type CatalogFilterPanelProps = {
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  clearLabel?: string;
  onClear?: () => void;
  showClear?: boolean;
};

const fieldBase =
  "h-11 w-full rounded-md border border-line-strong bg-transparent text-[15px] text-fg transition-colors duration-150 outline-none focus:border-fg focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

function CatalogFilterPanel({
  children,
  className,
  bodyClassName,
  clearLabel = "Clear Filters",
  onClear,
  showClear = false,
}: CatalogFilterPanelProps) {
  return (
    <section
      className={cn(
        "mb-6 flex items-center gap-4 max-md:flex-col max-md:items-stretch",
        className
      )}
      aria-label="Filters"
    >
      <div className={cn("flex min-w-0 flex-1 flex-col gap-4", bodyClassName)}>
        {children}
      </div>
      {showClear && onClear ? (
        <button
          type="button"
          onClick={onClear}
          className="shrink-0 self-start rounded-md px-3 py-2 text-sm text-fg-2 transition-colors duration-150 hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
        >
          {clearLabel}
        </button>
      ) : null}
    </section>
  );
}

type CatalogFilterRowProps = React.ComponentProps<"div">;

function CatalogFilterRow({ className, ...props }: CatalogFilterRowProps) {
  return <div className={cn("flex flex-wrap gap-3", className)} {...props} />;
}

type CatalogSearchFieldProps = Omit<React.ComponentProps<"input">, "type"> & {
  className?: string;
  inputClassName?: string;
};

function CatalogSearchField({
  className,
  inputClassName,
  ...props
}: CatalogSearchFieldProps) {
  return (
    <label className={cn("relative flex min-w-60 flex-1 items-center max-md:min-w-full", className)}>
      <Search size={16} className="pointer-events-none absolute left-3.5 text-fg-3" />
      <input
        type="text"
        className={cn(fieldBase, "pr-4 pl-10 placeholder:text-fg-3", inputClassName)}
        {...props}
      />
    </label>
  );
}

type CatalogSelectFieldProps = React.ComponentProps<"select"> & {
  className?: string;
  selectClassName?: string;
};

function CatalogSelectField({
  className,
  selectClassName,
  children,
  ...props
}: CatalogSelectFieldProps) {
  return (
    <div className={cn("relative flex min-w-44 items-center max-md:min-w-full", className)}>
      <select
        className={cn(fieldBase, "cursor-pointer appearance-none pr-10 pl-4", selectClassName)}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        size={16}
        className="pointer-events-none absolute right-3.5 text-fg-3"
      />
    </div>
  );
}

export {
  CatalogFilterPanel,
  CatalogFilterRow,
  CatalogSearchField,
  CatalogSelectField,
};
