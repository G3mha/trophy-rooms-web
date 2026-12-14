"use client";

import Link from "next/link";
import { gameHref } from "@/lib/links";
import { SHOWCASE_LISTS, type Profile, type ShowcaseGame } from "@/lib/profile";
import { cn } from "@/lib/utils";
import { SectionHeading } from "./SectionHeading";
import { CardCover, cardLinkClass, cardTitleClass, coverGridClass } from "./CardCover";

export const showcaseGridClass = `${coverGridClass} mt-4`;

/** A pinned game's cover, place and title, on the profile and in its editor alike */
export function ShowcaseCardContent({ game, index }: { game: ShowcaseGame; index: number }) {
  return (
    <>
      <CardCover src={game.coverUrl} title={game.title} />
      <span className="mt-2.5 flex items-baseline gap-1.5">
        <span className="text-sm text-fg-3 tabular-nums">{index + 1}</span>
        <span className={cn(cardTitleClass, "mt-0")}>{game.title}</span>
      </span>
    </>
  );
}

// The lists a user pinned to their profile, one section each. An empty list
// isn't shown.
export function ProfileShowcases({ profile }: { profile: Profile }) {
  const lists = SHOWCASE_LISTS.filter(({ key }) => (profile[key]?.length ?? 0) > 0);
  if (lists.length === 0) return null;

  return (
    <>
      {lists.map(({ key, title }) => (
        <section key={key} aria-labelledby={`showcase-${key}`}>
          <SectionHeading id={`showcase-${key}`} title={title} />
          <ol className={showcaseGridClass}>
            {profile[key]!.map((game, index) => (
              <li key={game.id}>
                <Link href={gameHref(game.slug)} className={cardLinkClass}>
                  <ShowcaseCardContent game={game} index={index} />
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </>
  );
}
