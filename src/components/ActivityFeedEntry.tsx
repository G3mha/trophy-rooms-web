"use client";

import Link from "next/link";
import { Trophy } from "lucide-react";
import { getDisplayName } from "@/lib/avatar-utils";
import { formatTimeAgo } from "@/lib/format";
import { gameHref, userHref } from "@/lib/links";
import { cn } from "@/lib/utils";
import { UserAvatar } from "./UserAvatar";
import type { RunStatus } from "./RunStatusControl";

export interface ActivityEntry {
  id: string;
  type: "RUN" | "TROPHY";
  userId: string;
  userName: string | null;
  gameSlug: string;
  gameTitle: string;
  releaseId: string;
  runStatus: RunStatus | null;
  happenedAt: string;
}

// A run's entry is its latest status change. The feed leaves out the backlog.
const RUN_VERB: Record<RunStatus, string> = {
  BACKLOG: "planned",
  PLAYING: "started playing",
  PAUSED: "paused",
  COMPLETED: "completed",
  DROPPED: "dropped",
};

const linkClass =
  "rounded-sm decoration-line-strong underline-offset-4 hover:underline focus-visible:underline focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

export function ActivityFeedEntry({
  entry,
  highlight = false,
}: {
  entry: ActivityEntry;
  /** This entry belongs to the signed-in user. */
  highlight?: boolean;
}) {
  const { type, userId, userName, gameSlug, gameTitle, releaseId, runStatus, happenedAt } = entry;
  const isPlatinum = type === "TROPHY";
  const profileHref = userHref(userId);
  const gameLink = (
    <Link href={gameHref(gameSlug, releaseId)} className={cn(linkClass, "text-fg")}>
      {gameTitle}
    </Link>
  );

  return (
    <li className="flex items-center gap-3 py-3 text-sm">
      <Link href={profileHref} tabIndex={-1} aria-hidden className="shrink-0">
        <UserAvatar name={userName} userId={userId} />
      </Link>

      <p className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-1.5">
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
            <span className="text-fg-2">{RUN_VERB[runStatus ?? "PLAYING"]}</span>
            {gameLink}
          </>
        )}
      </p>

      <time dateTime={happenedAt} className="shrink-0 whitespace-nowrap text-[13px] tabular-nums text-fg-3">
        {formatTimeAgo(happenedAt)}
      </time>
    </li>
  );
}
