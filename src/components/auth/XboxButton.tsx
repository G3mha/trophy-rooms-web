"use client";

import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";
import { XboxLogo } from "./BrandLogos";

interface XboxButtonProps {
  onClick: () => void;
  loading?: boolean;
  label?: string;
}

// Xbox sign-in button: white logo and label on Xbox green, matching the other providers' 40px height, full width and 4px radius.
export function XboxButton({ onClick, loading = false, label = "Continue with Xbox" }: XboxButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        "flex h-10 w-full items-center justify-center gap-[10px] rounded-[4px] border border-[#8E918F] bg-[#107C10] px-3 text-sm font-medium tracking-[0.25px] text-[#fff] transition-colors duration-150 hover:bg-[#0e6a0e]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
        "disabled:cursor-default disabled:border-[#8E918F]/15 disabled:bg-[#107C10]/40 disabled:text-[#fff]/40 disabled:hover:bg-[#107C10]/40"
      )}
      onClick={onClick}
      disabled={loading}
    >
      {loading ? <Loader2 className="h-5 w-5 shrink-0 animate-spin" /> : <XboxLogo className="h-5 w-5 shrink-0" />}
      <span>{label}</span>
    </button>
  );
}
