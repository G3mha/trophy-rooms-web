"use client";

import Link from "next/link";
import { CardCover, cardLinkClass, cardSubClass, cardTitleClass } from "./CardCover";

interface Platform {
  id: string;
  name: string;
  slug: string;
}

interface GameCardProps {
  id: string;
  title: string;
  description?: string | null;
  coverUrl?: string | null;
  achievementCount: number;
  trophyCount: number;
  platform?: Platform | null;
  compact?: boolean;
}

export function GameCard({ id, title, coverUrl, achievementCount, platform }: GameCardProps) {
  return (
    <Link href={`/games/${id}`} className={cardLinkClass}>
      <CardCover src={coverUrl} title={title} />
      <h3 className={cardTitleClass}>{title}</h3>
      <p className={platform ? cardSubClass : `${cardSubClass} tabular-nums`}>
        {platform ? platform.name : `${achievementCount} ${achievementCount === 1 ? "trophy" : "trophies"}`}
      </p>
    </Link>
  );
}
