"use client";

import Link from "next/link";
import { CardCover, cardLinkClass, cardSubClass, cardTitleClass } from "./CardCover";

interface Platform {
  id: string;
  name: string;
  slug: string;
}

interface GroupedGameCardProps {
  title: string;
  slug: string;
  coverUrl?: string | null;
  platforms: Platform[];
  totalAchievementCount: number;
  totalTrophyCount: number;
}

export function GroupedGameCard({
  title,
  slug,
  coverUrl,
  platforms,
  totalAchievementCount,
}: GroupedGameCardProps) {
  return (
    <Link href={`/games/title/${slug}`} className={cardLinkClass}>
      <CardCover src={coverUrl} title={title} />
      <h3 className={cardTitleClass}>{title}</h3>
      {platforms.length > 0 ? (
        <p className="line-clamp-2 text-[13px] text-fg-3">{platforms.map((p) => p.name).join(", ")}</p>
      ) : (
        <p className={`${cardSubClass} tabular-nums`}>
          {totalAchievementCount} {totalAchievementCount === 1 ? "trophy" : "trophies"}
        </p>
      )}
    </Link>
  );
}
