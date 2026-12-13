"use client";

import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";
import { DiscordLogo } from "./BrandLogos";

interface DiscordButtonProps {
  onClick: () => void;
  loading?: boolean;
  label?: string;
}

// Discord sign-in button: white logo and label on Discord blurple (discord.com/branding), matching the Google button's 40px height, full width and 4px radius.
export function DiscordButton({
  onClick,
  loading = false,
  label = "Continue with Discord",
}: DiscordButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        "flex h-10 w-full items-center justify-center gap-[10px] rounded-[4px] border border-[#8E918F] bg-[#5865F2] px-3 text-sm font-medium tracking-[0.25px] text-[#fff] transition-colors duration-150 hover:bg-[#4752C4]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
        "disabled:cursor-default disabled:border-[#8E918F]/15 disabled:bg-[#5865F2]/40 disabled:text-[#fff]/40 disabled:hover:bg-[#5865F2]/40"
      )}
      onClick={onClick}
      disabled={loading}
    >
      {loading ? (
        <Loader2 className="h-5 w-5 shrink-0 animate-spin" />
      ) : (
        <DiscordLogo className="h-5 w-5 shrink-0" />
      )}
      <span>{label}</span>
    </button>
  );
}
