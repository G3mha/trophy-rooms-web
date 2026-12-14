"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Trophy } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { CardCover, CardTitle, cardSubClass } from "./CardCover";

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
  // A small button at the end of the title row, like cardActionClass's edit pencil
  action?: ReactNode;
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
  action,
}: GameProgressCardProps) {
  // The API reports 0 to 1. Round down, so 199 of 200 reads 99% rather than 100%
  const percent = Math.floor(percentComplete * 100);

  return (
    // The title's link stretches over the whole card (z-1 clears the progress bar, which is
    // positioned), so the cover and lines click through to it. The action, a button that
    // can't sit inside a link, stays above it
    <div className="group/card relative min-w-0">
      <CardCover src={gameCoverUrl} title={gameTitle} />
      <div className="flex items-start gap-1">
        <Link
          href={href}
          className="group min-w-0 flex-1 outline-none after:absolute after:inset-0 after:z-1 after:rounded-sm focus-visible:after:ring-2 focus-visible:after:ring-fg focus-visible:after:ring-offset-2 focus-visible:after:ring-offset-bg"
        >
          <CardTitle title={gameTitle} platforms={platforms} />
        </Link>
        {/* h-5 matches the title's first line; -mr-1 lines the icon up with the cover's edge.
            It shows on hover or focus where a pointer can hover, and always on touch screens */}
        {action && (
          <div className="relative z-10 -mr-1 mt-2.5 flex h-5 shrink-0 items-center [@media(hover:hover)]:opacity-0 group-hover/card:opacity-100 group-focus-within/card:opacity-100">
            {action}
          </div>
        )}
      </div>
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
    </div>
  );
}
