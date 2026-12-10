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
      <p className={`${cardSubClass} tabular-nums`}>
        {platforms.length > 0
          ? platforms.map((p) => p.name).join(", ")
          : `${totalAchievementCount} trophies`}
      </p>
    </Link>
  );
}
