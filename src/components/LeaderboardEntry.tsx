"use client";

import Link from "next/link";
import { Medal } from "lucide-react";
import { getDisplayName } from "@/lib/avatar-utils";
import { gameHref, userHref } from "@/lib/links";
import { cn } from "@/lib/utils";
import { UserAvatar } from "./UserAvatar";
import { TIER_STYLES } from "./AchievementCard";

interface LeaderboardEntryProps {
  rank: number;
  userId: string;
  userName: string | null;
  value: number;
  valueLabel: React.ReactNode;
  secondaryValue?: number;
  secondaryLabel?: React.ReactNode;
  /** This entry belongs to the signed-in user. */
  highlight?: boolean;
}

const linkClass =
  "rounded-sm decoration-line-strong underline-offset-4 hover:underline focus-visible:underline focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

const MEDAL_TEXT = [TIER_STYLES.GOLD.text, TIER_STYLES.SILVER.text, TIER_STYLES.BRONZE.text];

function Rank({ rank }: { rank: number }) {
  if (rank <= 3) {
    return (
      <span className="flex">
        <Medal size={18} aria-hidden className={MEDAL_TEXT[rank - 1]} />
        <span className="sr-only">Rank {rank}</span>
      </span>
    );
  }
  return <span className="tabular-nums text-fg-3">{rank}</span>;
}

function Player({
  userId,
  userName,
  highlight,
  children,
}: {
  userId: string;
  userName: string | null;
  highlight: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <div className="flex min-w-0 items-center">
        <Link
          href={userHref(userId)}
          className={cn(linkClass, "flex min-w-0 items-center gap-3")}
        >
          <UserAvatar name={userName} userId={userId} />
          <span className="min-w-0 truncate">{getDisplayName(userName, userId)}</span>
        </Link>
        {highlight && <span className="shrink-0 whitespace-pre text-fg-3"> (you)</span>}
      </div>
      {children}
    </div>
  );
}

const rowClass = "grid grid-cols-[32px_1fr_auto] items-center gap-3 py-3 text-sm";

export function LeaderboardEntry({
  rank,
  userId,
  userName,
  value,
  valueLabel,
  secondaryValue,
  secondaryLabel,
  highlight = false,
}: LeaderboardEntryProps) {
  return (
    <li className={rowClass}>
      <Rank rank={rank} />
      <Player userId={userId} userName={userName} highlight={highlight} />
      <div className="flex items-baseline justify-end gap-4">
        <span>
          <span className="text-[15px] font-semibold tabular-nums">{value.toLocaleString()}</span>{" "}
          <span className="text-fg-3">{valueLabel}</span>
        </span>
        {secondaryValue !== undefined && secondaryLabel && (
          <span className="text-fg-2 max-sm:hidden">
            <span className="tabular-nums">{secondaryValue.toLocaleString()}</span> {secondaryLabel}
          </span>
        )}
      </div>
    </li>
  );
}

// Specialized entry for fastest completions
interface FastestCompletionEntryProps {
  rank: number;
  userId: string;
  userName: string | null;
  gameSlug: string;
  gameTitle: string;
  releaseId: string;
  completionTimeHours: number;
  completedAt: string;
  highlight?: boolean;
}

function formatCompletionTime(hours: number): string {
  if (hours < 1) {
    return `${Math.round(hours * 60)}m`;
  }
  if (hours < 24) {
    return `${hours.toFixed(1)}h`;
  }
  const days = Math.floor(hours / 24);
  const remainingHours = Math.round(hours % 24);
  if (remainingHours === 0) {
    return `${days}d`;
  }
  return `${days}d ${remainingHours}h`;
}

export function FastestCompletionEntry({
  rank,
  userId,
  userName,
  gameSlug,
  gameTitle,
  releaseId,
  completionTimeHours,
  completedAt,
  highlight = false,
}: FastestCompletionEntryProps) {
  return (
    <li className={rowClass}>
      <Rank rank={rank} />
      <Player userId={userId} userName={userName} highlight={highlight}>
        <p className="mt-0.5 flex min-w-0 items-baseline gap-2 text-[13px] text-fg-3">
          <Link href={gameHref(gameSlug, releaseId)} className={cn(linkClass, "min-w-0 truncate")}>
            {gameTitle}
          </Link>
          <span className="shrink-0 tabular-nums">{new Date(completedAt).toLocaleDateString()}</span>
        </p>
      </Player>
      <div className="flex flex-col items-end">
        <span className="font-semibold tabular-nums">{formatCompletionTime(completionTimeHours)}</span>
        <span className="text-[12px] text-fg-3">completion time</span>
      </div>
    </li>
  );
}
