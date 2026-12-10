"use client";

import Link from "next/link";
import { SHOWCASE_LISTS, type Profile } from "@/lib/profile";
import { cn } from "@/lib/utils";
import { CardCover, cardLinkClass, cardTitleClass } from "./CardCover";

// The lists a user pinned to their profile, one section each. An empty list
// isn't shown.
export function ProfileShowcases({ profile }: { profile: Profile }) {
  const lists = SHOWCASE_LISTS.filter(({ key }) => (profile[key]?.length ?? 0) > 0);
  if (lists.length === 0) return null;

  return (
    <>
      {lists.map(({ key, title }) => (
        <section key={key} aria-labelledby={`showcase-${key}`}>
          <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
            <h2 id={`showcase-${key}`} className="heading-display text-[24px]">
              {title}
            </h2>
          </div>
          {/* px-1 and pt-4 keep the cards' focus rings inside the scroll area */}
          <ol className="-mx-1 flex gap-4 overflow-x-auto px-1 pt-4 pb-2">
            {profile[key]!.map((game, index) => (
              <li key={game.id} className="w-[132px] flex-none">
                <Link href={`/games/title/${game.slug}`} className={cardLinkClass}>
                  <CardCover src={game.coverUrl} title={game.title} />
                  <span className="mt-2.5 flex items-baseline gap-1.5">
                    <span className="text-sm text-fg-3 tabular-nums">{index + 1}</span>
                    <span className={cn(cardTitleClass, "mt-0")}>{game.title}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </>
  );
}
