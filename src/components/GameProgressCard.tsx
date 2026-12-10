"use client";

import Link from "next/link";
import { Trophy } from "lucide-react";
import { titleSlug } from "@/lib/slug-utils";
import { Progress } from "@/components/ui/progress";
import { CardCover, cardLinkClass, cardSubClass, cardTitleClass } from "./CardCover";

interface GameProgressCardProps {
  gameTitle: string;
  gameCoverUrl?: string | null;
  earnedCount: number;
  totalCount: number;
  percentComplete: number;
  hasTrophy: boolean;
  trophyEarnedAt?: string | null;
  compact?: boolean;
}

export function GameProgressCard({
  gameTitle,
  gameCoverUrl,
  earnedCount,
  totalCount,
  percentComplete,
  hasTrophy,
  trophyEarnedAt,
}: GameProgressCardProps) {
  // The API reports 0 to 1. Round down, so 199 of 200 reads 99% rather than 100%
  const percent = Math.floor(percentComplete * 100);
  // Progress is tracked per family, so the card opens the family page. Its
  // slug is the lowercased title with dashes, the same as the home page's.
  const href = `/games/title/${titleSlug(gameTitle)}`;

  return (
    <Link href={href} className={cardLinkClass}>
      <CardCover src={gameCoverUrl} title={gameTitle} />
      <h3 className={cardTitleClass}>{gameTitle}</h3>
      <div className="mt-1.5 flex items-center gap-2">
        <Progress value={percent} aria-label={`${gameTitle} progress`} className="min-w-0 flex-1" />
        <span className="shrink-0 text-[13px] text-fg-3 tabular-nums">
          {earnedCount}/{totalCount}
        </span>
      </div>
      {hasTrophy && (
        <p className={`${cardSubClass} mt-1 flex items-center gap-1.5 tabular-nums`}>
          <Trophy size={13} aria-hidden className="shrink-0 text-platinum" />
          <span className="truncate">
            {trophyEarnedAt
              ? `Platinum ${new Date(trophyEarnedAt).toLocaleDateString()}`
              : "Platinum"}
          </span>
        </p>
      )}
    </Link>
  );
}
