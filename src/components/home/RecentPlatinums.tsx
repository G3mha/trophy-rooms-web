import Link from "next/link";
import { getDisplayName } from "@/lib/avatar-utils";
import { formatTimeAgo } from "@/lib/format";
import { gameHref, userHref } from "@/lib/links";
import { SectionHeading } from "../SectionHeading";

export interface RecentPlatinum {
  id: string;
  userId: string;
  userName?: string | null;
  gameSlug: string;
  gameTitle: string;
  releaseId: string;
  happenedAt: string;
}

const linkClass =
  "rounded-sm font-semibold decoration-line-strong underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

export function RecentPlatinums({ items }: { items: RecentPlatinum[] }) {
  if (items.length === 0) return null;
  return (
    <section>
      <SectionHeading title="Recent platinums" link={{ href: "/activity", label: "Activity" }} />
      <ul className="mt-1 divide-y divide-line">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-4 py-3 text-sm">
            <i aria-hidden className="size-2 shrink-0 rounded-full bg-platinum" />
            <p className="min-w-0 flex-1">
              <Link href={userHref(item.userId)} className={linkClass}>
                {getDisplayName(item.userName, item.userId)}
              </Link>{" "}
              <span className="text-fg-2">earned the Platinum for</span>{" "}
              <Link href={gameHref(item.gameSlug, item.releaseId)} className={linkClass}>
                {item.gameTitle}
              </Link>
            </p>
            <time dateTime={item.happenedAt} className="shrink-0 text-[13px] tabular-nums text-fg-3">
              {formatTimeAgo(item.happenedAt)}
            </time>
          </li>
        ))}
      </ul>
    </section>
  );
}
