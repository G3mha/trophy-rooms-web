import Link from "next/link";
import { getDisplayName } from "@/lib/avatar-utils";
import { formatTimeAgo } from "@/lib/format";
import { gameHref, userHref } from "@/lib/links";
import { cn } from "@/lib/utils";
import { CardCover } from "../CardCover";
import { SectionHeading } from "../SectionHeading";

export interface RecentPlatinum {
  id: string;
  userId: string;
  userName?: string | null;
  gameSlug: string;
  gameTitle: string;
  coverUrl?: string | null;
  releaseId: string;
  happenedAt: string;
}

const linkClass =
  "block truncate rounded-sm decoration-line-strong underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-fg";

// The heading says what was earned and the covers set the rows apart, so there's no trophy, sentence or line between them
export function RecentPlatinums({ items }: { items: RecentPlatinum[] }) {
  if (items.length === 0) return null;
  return (
    <section>
      <SectionHeading title="Recent Platinums" link={{ href: "/activity", label: "Activity" }} />
      <ul className="mt-2 grid gap-x-8 md:grid-cols-3">
        {items.map((item) => (
          <li key={item.id} className="flex min-w-0 items-center gap-3 py-2">
            <div className="w-9 shrink-0">
              <CardCover src={item.coverUrl} title={item.gameTitle} />
            </div>
            <div className="min-w-0 flex-1">
              <Link href={gameHref(item.gameSlug, item.releaseId)} className={cn(linkClass, "text-sm font-medium")}>
                {item.gameTitle}
              </Link>
              <Link href={userHref(item.userId)} className={cn(linkClass, "text-[13px] text-fg-2")}>
                {getDisplayName(item.userName, item.userId)}
              </Link>
            </div>
            <time dateTime={item.happenedAt} className="shrink-0 text-[13px] tabular-nums text-fg-3">
              {formatTimeAgo(item.happenedAt)}
            </time>
          </li>
        ))}
      </ul>
    </section>
  );
}
