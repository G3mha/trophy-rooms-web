"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SelectableButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  selected: boolean;
  icon?: React.ReactNode;
}

const SelectableButton = React.forwardRef<
  HTMLButtonElement,
  SelectableButtonProps
>(({ className, selected, icon, children, ...props }, ref) => {
  return (
    <button
      ref={ref}
      type="button"
      aria-pressed={selected}
      className={cn(
        "flex items-center gap-2 px-3 py-2 text-sm text-left rounded-md cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
        selected
          ? "border border-fg text-fg"
          : "border border-line-strong text-fg-2 hover:text-fg",
        className
      )}
      {...props}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span className="flex-1">{children}</span>
      {selected && (
        <Check size={16} className="shrink-0 text-fg" />
      )}
    </button>
  );
});

SelectableButton.displayName = "SelectableButton";

export { SelectableButton };
