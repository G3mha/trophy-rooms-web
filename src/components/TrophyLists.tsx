"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { ChevronRight, Eye, EyeOff, Flag } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { Button } from "./ui/button";
import { ReportDialog } from "./ReportDialog";
import { FilterTabs, type FilterTab } from "./FilterTabs";
import type { AchievementTier } from "./AchievementCard";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { cn } from "@/lib/utils";

// What the trophy lists need to know about a trophy
interface Trophy {
  id: string;
  tier?: AchievementTier;
  isCompleted?: boolean;
}

// Someone else's public custom list can be reported
export const reportableId = (set: { id: string; type?: string | null; visibility?: string | null; createdByMe?: boolean | null }) =>
  set.type === "CUSTOM" && set.visibility === "PUBLIC" && set.createdByMe === false ? set.id : undefined;

export type TrophyFilter = "all" | "left" | "earned";

// "list" keeps the order the API returns, which is the list's own order
export type TrophySort = "list" | "tier";

const FILTER_TABS: FilterTab<TrophyFilter>[] = [
  { label: "All", value: "all" },
  { label: "Not earned", value: "left" },
  { label: "Earned", value: "earned" },
];

export const showsUnderFilter = (filter: TrophyFilter, trophy: Trophy) =>
  filter === "all" || (filter === "earned") === Boolean(trophy.isCompleted);

// The backend awards the Platinum, so progress counts never include it
export const notPlatinum = (trophy: Trophy) => trophy.tier !== "PLATINUM";

const TIER_RANK: Record<AchievementTier, number> = { PLATINUM: 4, GOLD: 3, SILVER: 2, BRONZE: 1 };

// Best tier first
export function sortByTier<T extends { tier?: AchievementTier }>(trophies: T[]): T[] {
  return [...trophies].sort((a, b) => TIER_RANK[b.tier ?? "BRONZE"] - TIER_RANK[a.tier ?? "BRONZE"]);
}

export function sortTrophies<T extends { tier?: AchievementTier }>(trophies: T[], sort: TrophySort): T[] {
  return sort === "tier" ? sortByTier(trophies) : trophies;
}

export function TrophyGrid({ children }: { children: ReactNode }) {
  return <div className="flex flex-col divide-y divide-line border-t border-line">{children}</div>;
}

export function FilterEmpty({ filter }: { filter: TrophyFilter }) {
  return <p className="py-6 text-sm text-fg-3">{filter === "earned" ? "Nothing earned yet." : "All earned."}</p>;
}

interface TrophyToolbarProps {
  // Only a signed-in player has anything earned to filter by
  showFilter: boolean;
  filter: TrophyFilter;
  onFilterChange: (filter: TrophyFilter) => void;
  // Only when some trophy has a description to reveal
  showReveal: boolean;
  revealAll: boolean;
  onRevealAllChange: (revealAll: boolean) => void;
  sort?: TrophySort;
  // The sort control shows only when this is given
  onSortChange?: (sort: TrophySort) => void;
  // What list order means for this list, e.g. "Official order"
  sortLabel?: string;
}

export function TrophyToolbar({
  showFilter,
  filter,
  onFilterChange,
  showReveal,
  revealAll,
  onRevealAllChange,
  sort = "list",
  onSortChange,
  sortLabel = "List order",
}: TrophyToolbarProps) {
  if (!showFilter && !showReveal && !onSortChange) return null;
  const sortLabels: Record<TrophySort, string> = { list: sortLabel, tier: "By tier" };
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 py-4 text-[13px]">
      {showFilter && (
        <FilterTabs tabs={FILTER_TABS} value={filter} onChange={onFilterChange} className="border-b-0" />
      )}
      <div className="ml-auto flex items-center gap-4">
        {showReveal && (
          <button
            type="button"
            className="flex items-center gap-1.5 rounded-sm text-fg-2 transition-colors duration-150 hover:text-fg focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
            onClick={() => onRevealAllChange(!revealAll)}
            // The visible words lead the name, so voice control still finds "Show all"
            aria-label={revealAll ? "Hide all descriptions" : "Show all descriptions"}
          >
            {revealAll ? <EyeOff size={15} /> : <Eye size={15} />}
            {/* Both phrases share one cell, so the button keeps the longer one's width.
                Its right side is fixed by the sort menu, so the icon then never moves */}
            <span className="grid">
              <span aria-hidden className="invisible col-start-1 row-start-1">Show all</span>
              <span aria-hidden className="invisible col-start-1 row-start-1">Hide all</span>
              <span className="col-start-1 row-start-1">{revealAll ? "Hide all" : "Show all"}</span>
            </span>
          </button>
        )}
        {onSortChange && (
          <Select value={sort} onValueChange={(value) => value && onSortChange(value as TrophySort)}>
            <SelectTrigger aria-label="Sort trophies" className="min-h-8 w-auto gap-2 px-3 py-1 text-[13px]">
              <SelectValue>{(value: TrophySort) => sortLabels[value]}</SelectValue>
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              <SelectItem value="list">{sortLabels.list}</SelectItem>
              <SelectItem value="tier">{sortLabels.tier}</SelectItem>
            </SelectContent>
          </Select>
        )}
      </div>
    </div>
  );
}

interface TrophySetProps<T extends Trophy> {
  title: string;
  // A line under the title, e.g. why the list doesn't count
  note?: string;
  achievements: T[];
  filter: TrophyFilter;
  isSignedIn: boolean;
  defaultOpen?: boolean;
  sort?: TrophySort;
  renderAchievement: (achievement: T) => ReactNode;
  // The list's id, when someone else's public custom list can be reported
  reportId?: string;
}

export function ReportListButton({ id, label = "Report list" }: { id: string; label?: string }) {
  const [reporting, setReporting] = useState(false);
  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setReporting(true)}>
        <Flag size={16} aria-hidden />
        {label}
      </Button>
      <ReportDialog target="LIST" targetId={id} open={reporting} onOpenChange={setReporting} />
    </>
  );
}

// One trophy list, folded behind its name and count
export function TrophySet<T extends Trophy>({
  title,
  note,
  achievements,
  filter,
  isSignedIn,
  defaultOpen = false,
  sort = "tier",
  renderAchievement,
  reportId,
}: TrophySetProps<T>) {
  const { isSignedIn: viewerSignedIn } = useAuth();
  const counted = achievements.filter(notPlatinum);
  const visible = sortTrophies(achievements, sort).filter((a) => showsUnderFilter(filter, a));
  return (
    <details className="group border-t border-line" open={defaultOpen}>
      <summary
        className={cn(
          "flex list-none items-center gap-2 rounded-sm py-3.5 [&::-webkit-details-marker]:hidden",
          "focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-fg focus-visible:outline-none"
        )}
      >
        <ChevronRight size={18} className="shrink-0 text-fg-3 group-open:rotate-90" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-medium">{title}</span>
          {note && <span className="block text-[13px] text-fg-3">{note}</span>}
        </span>
        <span className="shrink-0 text-[13px] tabular-nums text-fg-3">
          {isSignedIn
            ? `${counted.filter((a) => a.isCompleted).length} of ${counted.length}`
            : `${counted.length} ${counted.length === 1 ? "trophy" : "trophies"}`}
        </span>
      </summary>
      <div className="pb-4">
        {reportId && viewerSignedIn && (
          <div className="pb-2">
            <ReportListButton id={reportId} />
          </div>
        )}
        {visible.length > 0 ? (
          <TrophyGrid>{visible.map(renderAchievement)}</TrophyGrid>
        ) : achievements.length > 0 ? (
          <FilterEmpty filter={filter} />
        ) : (
          <p className="py-6 text-sm text-fg-3">No trophies in this list yet.</p>
        )}
      </div>
    </details>
  );
}
