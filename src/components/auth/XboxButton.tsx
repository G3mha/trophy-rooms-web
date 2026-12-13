"use client";

import { Gamepad2, Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

interface XboxButtonProps {
  onClick: () => void;
  loading?: boolean;
  label?: string;
}

// Xbox sign-in button: the same 40px height, full width and 4px radius as the
// other providers, in our own colors. It carries no Xbox or Microsoft logo:
// their brand rules don't cover a "Continue with Xbox" button.
export function XboxButton({ onClick, loading = false, label = "Continue with Xbox" }: XboxButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        "flex h-10 w-full items-center justify-center gap-[10px] rounded-[4px] border border-line-strong bg-surface px-3 text-sm font-medium tracking-[0.25px] text-fg transition-colors duration-150 hover:border-fg-3",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
        "disabled:cursor-default disabled:opacity-40"
      )}
      onClick={onClick}
      disabled={loading}
    >
      {loading ? <Loader2 className="h-5 w-5 shrink-0 animate-spin" /> : <Gamepad2 className="h-5 w-5 shrink-0" />}
      <span>{label}</span>
    </button>
  );
}
