"use client";

import { Roboto } from "next/font/google";
import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";
import { GoogleLogo } from "./BrandLogos";

const roboto = Roboto({ weight: "500", subsets: ["latin"] });

interface GoogleButtonProps {
  onClick: () => void;
  loading?: boolean;
  label?: string;
}

// Google dark-theme button spec (developers.google.com/identity/branding-guidelines):
// fill #131314, 1px #8E918F stroke, #E3E3E3 text at Roboto Medium 14px,
// 40px height, 20px logo, 12px side padding, 10px logo-to-text gap, 4px radius.
export function GoogleButton({
  onClick,
  loading = false,
  label = "Continue with Google",
}: GoogleButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        roboto.className,
        "flex h-10 w-full items-center justify-center gap-[10px] rounded-[4px] border border-[#8E918F] bg-[#131314] px-3 text-sm tracking-[0.25px] text-[#E3E3E3] transition-colors duration-150 hover:bg-[#2A2A2B]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
        "disabled:cursor-default disabled:border-[#8E918F]/15 disabled:bg-[#131314]/40 disabled:text-[#E3E3E3]/40 disabled:hover:bg-[#131314]/40"
      )}
      onClick={onClick}
      disabled={loading}
    >
      {loading ? (
        <Loader2 className="h-5 w-5 shrink-0 animate-spin" />
      ) : (
        <GoogleLogo className="h-5 w-5 shrink-0" />
      )}
      <span>{label}</span>
    </button>
  );
}
