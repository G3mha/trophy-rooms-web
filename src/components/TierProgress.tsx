import { cn } from "@/lib/utils";

export type TierCount = { tier: "GOLD" | "SILVER" | "BRONZE"; earned: number; total: number };

const TIER_STYLE: Record<TierCount["tier"], { label: string; fill: string }> = {
  GOLD: { label: "Gold", fill: "bg-gold" },
  SILVER: { label: "Silver", fill: "bg-silver" },
  BRONZE: { label: "Bronze", fill: "bg-bronze" },
};

/** One bar segment per tier, sized by the tier's share of the list. */
export function TierProgress({ tiers, showEarned }: { tiers: TierCount[]; showEarned: boolean }) {
  const shown = tiers.filter((t) => t.total > 0);
  if (shown.length === 0) return null;
  const summary = shown
    .map((t) => (showEarned ? `${t.earned} of ${t.total} ${TIER_STYLE[t.tier].label.toLowerCase()}` : `${t.total} ${TIER_STYLE[t.tier].label.toLowerCase()}`))
    .join(", ");

  return (
    <div>
      <div role="img" aria-label={showEarned ? `${summary} earned` : summary} className="flex h-1 gap-[3px]">
        {shown.map((t) => (
          <div key={t.tier} className="relative overflow-hidden rounded-[1px] bg-white/[0.08]" style={{ flexGrow: t.total }}>
            {showEarned && (
              <div className={cn("absolute inset-y-0 left-0", TIER_STYLE[t.tier].fill)} style={{ width: `${(t.earned / t.total) * 100}%` }} />
            )}
          </div>
        ))}
      </div>
      <div className="mt-3.5 flex flex-wrap gap-x-8 gap-y-1 text-[13px] text-fg-2" aria-hidden>
        {shown.map((t) => (
          <span key={t.tier} className="tabular-nums">
            <i className={cn("mr-2 inline-block size-2 rounded-full align-[1px]", TIER_STYLE[t.tier].fill)} />
            {showEarned ? (
              <>
                <b className="font-semibold text-fg">{t.earned}</b> / {t.total} {TIER_STYLE[t.tier].label}
              </>
            ) : (
              <>
                {t.total} {TIER_STYLE[t.tier].label}
              </>
            )}
          </span>
        ))}
      </div>
    </div>
  );
}
