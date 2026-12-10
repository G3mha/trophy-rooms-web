import Link from "next/link";
import { getDisplayName } from "@/lib/avatar-utils";

export interface RecentPlatinum {
  id: string;
  userId: string;
  userName?: string | null;
  gameTitle: string;
  earnedAt: string;
}

const shortDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });

export function RecentPlatinums({ items }: { items: RecentPlatinum[] }) {
  if (items.length === 0) return null;
  return (
    <section>
      <div className="flex items-baseline justify-between border-b border-line pb-4">
        <h2 className="heading-display text-[24px]">Recent platinums</h2>
        <Link
          href="/activity"
          className="rounded-sm text-[13px] text-fg-2 hover:text-fg focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
        >
          Activity
        </Link>
      </div>
      <ul className="divide-y divide-line">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-4 py-3 text-sm">
            <i aria-hidden className="size-2 shrink-0 rounded-full bg-platinum" />
            <p className="min-w-0 flex-1">
              <Link
                href={`/users/${item.userId}`}
                className="rounded-sm font-semibold decoration-line-strong underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
              >
                {getDisplayName(item.userName, item.userId)}
              </Link>{" "}
              <span className="text-fg-2">earned the platinum in</span>{" "}
              <span className="font-semibold">{item.gameTitle}</span>
            </p>
            <time dateTime={item.earnedAt} className="shrink-0 text-[13px] tabular-nums text-fg-3">
              {shortDate(item.earnedAt)}
            </time>
          </li>
        ))}
      </ul>
    </section>
  );
}
