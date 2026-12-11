"use client";

import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";
import { AppleLogo } from "./BrandLogos";

interface AppleButtonProps {
  onClick: () => void;
  loading?: boolean;
  label?: string;
}

// Apple sign-in button, dark style per Apple HIG: white logo and label on
// black, matching the Google button's 40px height, full width and 4px radius.
export function AppleButton({
  onClick,
  loading = false,
  label = "Continue with Apple",
}: AppleButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        "flex h-10 w-full items-center justify-center gap-[10px] rounded-[4px] border border-[#8E918F] bg-[#000] px-3 text-sm font-medium tracking-[0.25px] text-[#fff] transition-colors duration-150 hover:bg-[#262626]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
        "disabled:cursor-default disabled:border-[#8E918F]/15 disabled:bg-[#000]/40 disabled:text-[#fff]/40 disabled:hover:bg-[#000]/40"
      )}
      onClick={onClick}
      disabled={loading}
    >
      {loading ? (
        <Loader2 className="h-5 w-5 shrink-0 animate-spin" />
      ) : (
        <AppleLogo className="h-5 w-5 shrink-0" />
      )}
      <span>{label}</span>
    </button>
  );
}
