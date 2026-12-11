"use client";

import Link from "next/link";
import { gameHref } from "@/lib/links";
import { CardCover, cardLinkClass, cardSubClass, cardTitleClass } from "./CardCover";

export interface GameCardProps {
  slug: string;
  title: string;
  coverUrl?: string | null;
  achievementCount: number;
  releases?: { platform?: { name?: string | null } | null }[] | null;
}

export function GameCard({ slug, title, coverUrl, achievementCount, releases }: GameCardProps) {
  // A game has a release per platform and edition, so platforms repeat
  const platforms = [...new Set(releases?.map((release) => release.platform?.name).filter(Boolean))].join(", ");
  return (
    <Link href={gameHref(slug)} className={cardLinkClass}>
      <CardCover src={coverUrl} title={title} />
      <h3 className={cardTitleClass}>{title}</h3>
      {platforms ? (
        <p className="line-clamp-2 text-[13px] text-fg-3">{platforms}</p>
      ) : (
        <p className={`${cardSubClass} tabular-nums`}>
          {achievementCount} {achievementCount === 1 ? "trophy" : "trophies"}
        </p>
      )}
    </Link>
  );
}
