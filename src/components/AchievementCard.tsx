"use client";

import { useState } from "react";
import { Check, Eye, EyeOff, Trophy } from "lucide-react";
import { AppImage } from "./AppImage";
import { cn } from "@/lib/utils";

export type AchievementTier = "BRONZE" | "SILVER" | "GOLD" | "PLATINUM";

/** Whether a trophy shows a description. The Platinum never does: its one line is "Earn every trophy". */
export const hasDescription = (a: { description?: string | null; tier?: AchievementTier | null }) =>
  Boolean(a.description) && a.tier !== "PLATINUM";

interface AchievementCardProps {
  id: string;
  title: string;
  description?: string | null;
  iconUrl?: string | null;
  tier?: AchievementTier;
  // Undefined when there's no viewer to have earned it, e.g. signed out
  isCompleted?: boolean;
  // When the viewer earned it. Null for old bulk imports, whose date is the import.
  earnedAt?: string | null;
  // Percent of the list's players who earned it, 0 to 100. Null when nobody plays it yet.
  earnedPercent?: number | null;
  gameName?: string;
  // Shows the description without the per-trophy reveal
  revealDescription?: boolean;
  onToggle?: (id: string) => void;
  // While its tick is being saved
  disabled?: boolean;
}

export const TIER_STYLES: Record<AchievementTier, { label: string; ring: string; text: string }> = {
  BRONZE: { label: "Bronze", ring: "ring-bronze", text: "text-bronze" },
  SILVER: { label: "Silver", ring: "ring-silver", text: "text-silver" },
  GOLD: { label: "Gold", ring: "ring-gold", text: "text-gold" },
  PLATINUM: { label: "Platinum", ring: "ring-platinum", text: "text-platinum" },
};

const focusRing =
  "focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

function earnedText(isCompleted: boolean | undefined, earnedAt: string | null | undefined) {
  if (isCompleted && earnedAt) {
    return new Date(earnedAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  }
  if (isCompleted) return "Earned";
  if (isCompleted === false) return "Not earned";
  return null;
}

export function AchievementCard({
  id,
  title,
  description,
  iconUrl,
  tier = "BRONZE",
  isCompleted,
  earnedAt,
  earnedPercent = null,
  gameName,
  revealDescription = false,
  onToggle,
  disabled = false,
}: AchievementCardProps) {
  const tierInfo = TIER_STYLES[tier];
  const shownDescription = hasDescription({ description, tier }) ? description : null;
  // Descriptions can spoil the game, so each one stays hidden until asked for
  const [showDescription, setShowDescription] = useState(false);
  const descriptionShown = revealDescription || showDescription;
  const locked = isCompleted === false;
  const earned = earnedText(isCompleted, earnedAt);

  return (
    <div className="flex items-center gap-4 py-3">
      <div className={cn("size-[52px] shrink-0 rounded-sm p-0.5 ring-1 ring-inset", tierInfo.ring)}>
        <AppImage
          src={iconUrl}
          alt=""
          className={cn("size-full rounded-[3px] object-cover", locked && "grayscale brightness-[0.65]")}
          fallback={
            <span className={cn("flex size-full items-center justify-center", tierInfo.text)}>
              <Trophy size={20} />
            </span>
          }
        />
      </div>

      <div className="min-w-0 flex-1">
        <h4 className={cn("line-clamp-2 text-[15px] font-medium", locked ? "text-fg-2" : "text-fg")}>
          {title}
          <span className="sr-only">, {tierInfo.label}</span>
        </h4>
        {shownDescription && descriptionShown && <p className="mt-0.5 text-[13px] text-fg-3">{shownDescription}</p>}
        {(earnedPercent != null || gameName) && (
          <p className="mt-0.5 flex flex-wrap gap-x-2 text-[13px] text-fg-3">
            {gameName && <span>{gameName}</span>}
            {earnedPercent != null && <span>{Math.round(earnedPercent * 10) / 10}% of players</span>}
          </p>
        )}
      </div>

      {/* Its own column, so the list's eyes line up whatever each title's length.
          A row without a description keeps the slot, so the columns after it line up too */}
      {!revealDescription &&
        (shownDescription ? (
          <button
            type="button"
            className={cn("shrink-0 rounded-sm p-1 text-fg-3 transition-colors duration-150 hover:text-fg-2", focusRing)}
            onClick={() => setShowDescription((shown) => !shown)}
            aria-expanded={showDescription}
            aria-label={showDescription ? `Hide the description of ${title}` : `Show the description of ${title}`}
          >
            {showDescription ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        ) : (
          <span aria-hidden className="size-6 shrink-0" />
        ))}

      <span
        aria-hidden
        className={cn("hidden w-16 shrink-0 text-[11px] font-semibold uppercase tracking-[0.1em] sm:block", tierInfo.text)}
      >
        {tierInfo.label}
      </span>

      {earned && (
        <span
          className={cn(
            "w-24 shrink-0 text-right text-[13px] tabular-nums",
            isCompleted ? "text-fg-2" : "text-fg-3"
          )}
        >
          {earned}
        </span>
      )}

      {onToggle && (
        <button
          type="button"
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-full border transition-colors duration-150",
            isCompleted ? "border-fg bg-fg text-bg" : "border-line-strong text-transparent hover:border-fg-3",
            "disabled:opacity-60",
            focusRing
          )}
          disabled={disabled}
          onClick={() => onToggle(id)}
          aria-pressed={isCompleted}
          aria-label={`${title} earned`}
        >
          <Check size={16} strokeWidth={3} />
        </button>
      )}
    </div>
  );
}
