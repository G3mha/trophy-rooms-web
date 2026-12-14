"use client";

import Link from "next/link";
import { gameHref } from "@/lib/links";
import { CardCover, cardLinkClass, cardSubClass, cardTitleClass } from "./CardCover";
import { PlatformIcons } from "./PlatformIcon";

export interface GameCardProps {
  slug: string;
  title: string;
  coverUrl?: string | null;
  achievementCount: number;
  releases?: { platform?: { slug: string; name: string } | null }[] | null;
}

export function GameCard({ slug, title, coverUrl, achievementCount, releases }: GameCardProps) {
  const platforms = (releases ?? []).flatMap((release) => (release.platform ? [release.platform] : []));
  return (
    <Link href={gameHref(slug)} className={cardLinkClass}>
      <CardCover src={coverUrl} title={title} />
      <h3 className={cardTitleClass}>{title}</h3>
      {platforms.length > 0 ? (
        <p className="line-clamp-2 text-[13px] text-fg-3">
          <PlatformIcons platforms={platforms} />
        </p>
      ) : (
        <p className={`${cardSubClass} tabular-nums`}>
          {achievementCount} {achievementCount === 1 ? "trophy" : "trophies"}
        </p>
      )}
    </Link>
  );
}
