"use client";

import Link from "next/link";
import { Trophy } from "lucide-react";
import { getDisplayName } from "@/lib/avatar-utils";
import { formatTimeAgo } from "@/lib/format";
import { titleSlug } from "@/lib/slug-utils";
import { cn } from "@/lib/utils";
import { UserAvatar } from "./UserAvatar";
import { TIER_STYLES, type AchievementTier } from "./AchievementCard";

type ActivityType = "achievement" | "trophy";

interface ActivityFeedEntryProps {
  id: string;
  type: ActivityType;
  userId: string;
  userName: string | null;
  achievementId?: string;
  achievementTitle?: string;
  achievementTier?: AchievementTier;
  gameId: string;
  gameTitle: string;
  earnedAt: string;
  /** This entry belongs to the signed-in user. */
  highlight?: boolean;
}

const linkClass =
  "rounded-sm decoration-line-strong underline-offset-4 hover:underline focus-visible:underline focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

export function ActivityFeedEntry({
  type,
  userId,
  userName,
  achievementTitle,
  achievementTier,
  gameTitle,
  earnedAt,
  highlight = false,
}: ActivityFeedEntryProps) {
  const isPlatinum = type === "trophy";
  const profileHref = `/users/${userId}`;
  const gameLink = (
    <Link
      href={`/games/title/${titleSlug(gameTitle)}`}
      className={cn(linkClass, isPlatinum ? "text-fg" : "text-fg-3")}
    >
      {gameTitle}
    </Link>
  );

  return (
    <li className="flex items-start gap-3 py-3 text-sm">
      <Link href={profileHref} tabIndex={-1} aria-hidden className="shrink-0">
        <UserAvatar name={userName} userId={userId} />
      </Link>

      <div className="min-w-0 flex-1">
        <p className="flex min-w-0 flex-wrap items-baseline gap-x-1.5">
          <span className="flex min-w-0 items-baseline">
            <Link href={profileHref} className={cn(linkClass, "min-w-0 truncate font-medium")}>
              {getDisplayName(userName, userId)}
            </Link>
            {highlight && <span className="shrink-0 whitespace-pre text-fg-3"> (you)</span>}
          </span>
          {isPlatinum ? (
            <>
              <span className="text-fg-2">earned the Platinum for</span>
              <span className="flex min-w-0 items-center gap-1.5">
                <Trophy size={14} aria-hidden className="shrink-0 text-platinum" />
                {gameLink}
              </span>
            </>
          ) : (
            <>
              <span className="text-fg-2">unlocked</span>
              <span className="text-fg">{achievementTitle}</span>
            </>
          )}
        </p>

        {!isPlatinum && (
          <p className="mt-0.5 flex min-w-0 items-center gap-1.5">
            <Trophy
              size={14}
              aria-hidden
              className={cn("shrink-0", TIER_STYLES[achievementTier ?? "BRONZE"].text)}
            />
            <span className="sr-only">{TIER_STYLES[achievementTier ?? "BRONZE"].label}, </span>
            {gameLink}
          </p>
        )}
      </div>

      <time
        dateTime={earnedAt}
        className="shrink-0 whitespace-nowrap text-[13px] tabular-nums text-fg-3"
      >
        {formatTimeAgo(earnedAt)}
      </time>
    </li>
  );
}
