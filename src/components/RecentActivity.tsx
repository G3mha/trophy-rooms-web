"use client";

import Link from "next/link";
import { Trophy } from "lucide-react";
import { formatTimeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import { TIER_STYLES, type AchievementTier } from "./AchievementCard";

interface RecentAchievement {
  id: string;
  createdAt: string;
  achievement?: {
    id: string;
    title: string;
    tier?: AchievementTier;
    achievementSet: {
      gameFamily?: {
        id: string;
        title: string;
        slug: string;
      };
    };
  };
}

// The user's latest trophies. Renders nothing when there are none.
export function RecentActivity({ achievements }: { achievements: RecentAchievement[] }) {
  const rows = achievements.flatMap((item) => {
    const game = item.achievement?.achievementSet?.gameFamily;
    return item.achievement && game ? [{ ...item, achievement: item.achievement, game }] : [];
  });
  if (rows.length === 0) return null;

  return (
    <section aria-labelledby="recent-activity">
      <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
        <h2 id="recent-activity" className="heading-display text-[24px]">
          Recent activity
        </h2>
      </div>
      <ul className="divide-y divide-line">
        {rows.map(({ id, createdAt, achievement, game }) => {
          const tier = TIER_STYLES[achievement.tier ?? "BRONZE"];
          return (
            <li key={id} className="flex items-center gap-3 py-3 text-sm">
              <Trophy size={16} aria-hidden className={cn("shrink-0", tier.text)} />
              <p className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2">
                <span className="text-fg">
                  {achievement.title}
                  <span className="sr-only">, {tier.label}</span>
                </span>
                <Link
                  href={`/games/title/${game.slug}`}
                  className="rounded-sm text-fg-3 decoration-line-strong underline-offset-4 hover:underline focus-visible:underline focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                >
                  {game.title}
                </Link>
              </p>
              <time dateTime={createdAt} className="shrink-0 text-[13px] text-fg-3 tabular-nums">
                {formatTimeAgo(createdAt)}
              </time>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
