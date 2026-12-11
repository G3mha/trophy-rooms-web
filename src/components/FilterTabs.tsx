"use client";

import { type ComponentType } from "react";

import { cn } from "@/lib/utils";

type IconComponent = ComponentType<{ size?: number; className?: string }>;

export interface FilterTab<T extends string> {
  label: string;
  value: T;
  icon?: IconComponent;
  count?: number;
}

interface FilterTabsProps<T extends string> {
  tabs: FilterTab<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Size of icons in pixels. Default: 16 */
  iconSize?: number;
  /** Additional CSS class for the container */
  className?: string;
  /** Names the tab row for assistive tech */
  label?: string;
}

export function FilterTabs<T extends string>({
  tabs,
  value,
  onChange,
  iconSize = 16,
  className,
  label,
}: FilterTabsProps<T>) {
  return (
    <div className={cn("min-w-0 border-b border-line", className)}>
      <div
        className="-mb-px flex gap-6 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        {...(label ? { role: "group", "aria-label": label } : {})}
      >
        {tabs.map((tab) => {
          const TabIcon = tab.icon;
          const isActive = value === tab.value;

          return (
            <button
              key={tab.value}
              type="button"
              className={cn(
                "flex shrink-0 items-center gap-2 whitespace-nowrap border-b border-transparent px-1 py-3 text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-fg",
                isActive ? "border-fg text-fg" : "text-fg-2 hover:text-fg",
              )}
              onClick={() => onChange(tab.value)}
              aria-pressed={isActive}
            >
              {TabIcon && <TabIcon size={iconSize} />}
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className="tabular-nums text-fg-3">{tab.count}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
