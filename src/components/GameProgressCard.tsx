"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Trophy } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { CardCover, CardTitle, cardLinkClass, cardSubClass } from "./CardCover";

interface GameProgressCardProps {
  href: string;
  gameTitle: string;
  // Logos beside the title
  platforms?: { slug: string; name: string }[];
  // Faint lines under the title, such as the platform. Empty ones are skipped
  lines?: ReactNode[];
  gameCoverUrl?: string | null;
  earnedCount: number;
  totalCount: number;
  percentComplete: number;
  hasTrophy: boolean;
  trophyEarnedAt?: string | null;
}

export function GameProgressCard({
  href,
  gameTitle,
  platforms,
  lines = [],
  gameCoverUrl,
  earnedCount,
  totalCount,
  percentComplete,
  hasTrophy,
  trophyEarnedAt,
}: GameProgressCardProps) {
  // The API reports 0 to 1. Round down, so 199 of 200 reads 99% rather than 100%
  const percent = Math.floor(percentComplete * 100);

  return (
    <Link href={href} className={cardLinkClass}>
      <CardCover src={gameCoverUrl} title={gameTitle} />
      <CardTitle title={gameTitle} platforms={platforms} />
      {lines.filter(Boolean).map((line, i) => (
        <p key={i} className="text-[13px] text-fg-3">
          {line}
        </p>
      ))}
      {/* A game with no trophies has nothing to show progress on */}
      {totalCount > 0 && (
        <div className="mt-1.5 flex items-center gap-2">
          <Progress value={percent} aria-label={`${gameTitle} progress`} className="min-w-0 flex-1" />
          <span className="shrink-0 text-[13px] text-fg-3 tabular-nums">
            {earnedCount}/{totalCount}
          </span>
        </div>
      )}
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
