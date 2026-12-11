"use client";

import { useState } from "react";
import Link from "next/link";
import { Info, Star } from "lucide-react";
import { Popover } from "@base-ui/react/popover";
import {
  AchievementCard,
  AppImage,
  EmptyState,
  ExpandableText,
  FilterEmpty,
  FilterTabs,
  PageShell,
  PageSkeleton,
  TierProgress,
  TrophyGrid,
  TrophySet,
  TrophyToolbar,
  notPlatinum,
  sortTrophies,
  type FilterTab,
  type TierCount,
  type TrophyFilter,
  type TrophySort,
} from "@/components";
import { CardCover } from "@/components/CardCover";
import type { AchievementTier } from "@/components/AchievementCard";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { dlcHref } from "@/lib/links";
import { cn, formatReleaseDate } from "@/lib/utils";

interface Platform {
  id: string;
  slug: string;
  name: string;
}

export interface Release {
  id: string;
  coverUrl?: string | null;
  platform: Platform;
  // Earliest first
  releaseDates: { date: string; region: string }[];
}

export interface GameDetailData {
  id: string;
  slug: string;
  title: string;
  description?: string | null;
  coverUrl?: string | null;
  developer?: string | null;
  publisher?: string | null;
  genre?: string | null;
  firstReleaseDate?: string | null;
  // The default edition first
  editions: { id: string; name: string; includedDlcs: { id: string; name: string }[]; releases: Release[] }[];
  dlcs: { id: string; name: string; coverUrl?: string | null }[];
}

interface Achievement {
  id: string;
  title: string;
  description?: string | null;
  iconUrl?: string | null;
  tier?: AchievementTier;
  earnedPercent: number | null;
}

export interface ReleaseLists {
  gatingAchievementSets: { id: string }[];
  // The gating lists first
  achievementSets: { id: string; title: string; achievements: Achievement[] }[];
}

const releasedOn = (release: Release) => release.releaseDates[0]?.date;

/** The release that came out first; undated ones go last. */
export const firstReleased = (releases: Release[]) =>
  [...releases].sort((a, b) => (releasedOn(a) ?? "~").localeCompare(releasedOn(b) ?? "~"))[0];

const blockLabel = "pb-3.5 pt-5 text-xs font-semibold uppercase tracking-[0.1em] text-fg-3";
const focusRing = "focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg";
// As wide as its longest label, within the screen
const pickerPopup = "w-auto min-w-[var(--anchor-width)] max-w-[calc(100vw-2rem)]";

function Thumb({ src, title }: { src?: string | null; title: string }) {
  return (
    <span className="size-10 shrink-0 overflow-hidden rounded-sm bg-surface ring-1 ring-white/[0.06]">
      <AppImage
        src={src}
        alt=""
        className="size-full object-cover"
        fallback={
          <span aria-hidden className="heading-display flex size-full items-center justify-center text-sm text-fg-3">
            {title.trim().charAt(0).toUpperCase()}
          </span>
        }
      />
    </span>
  );
}

function InfoBlock({ label, rows }: { label: string; rows: [string, string][] }) {
  return (
    <section className="border-b border-line pb-6">
      <h2 className={blockLabel}>{label}</h2>
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 text-sm">
        {rows.map(([term, value]) => (
          <div key={term} className="contents">
            <dt className="text-fg-2">{term}</dt>
            <dd className="text-right text-fg">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

type Tab = "trophies" | "editions" | "dlc";

export function GameDetail({
  game,
  release,
  onSelectRelease,
  lists,
  listsFailed,
}: {
  game: GameDetailData;
  release?: Release;
  onSelectRelease: (releaseId: string) => void;
  // Undefined while the release's lists load
  lists?: ReleaseLists | null;
  listsFailed: boolean;
}) {
  const [tab, setTab] = useState<Tab>("trophies");
  const [filter, setFilter] = useState<TrophyFilter>("all");
  const [revealAll, setRevealAll] = useState(false);
  const [sort, setSort] = useState<TrophySort>("tier");

  const releases = game.editions.flatMap((edition) => edition.releases);
  const editionOf = new Map(game.editions.flatMap((edition) => edition.releases.map((r) => [r.id, edition.name])));
  const releaseLabel = (r?: Release) => (r ? `${r.platform.name} · ${editionOf.get(r.id)}` : "");

  const gatingIds = new Set(lists?.gatingAchievementSets.map((set) => set.id));
  const gatingSets = lists?.achievementSets.filter((set) => gatingIds.has(set.id)) ?? [];
  const extraSets = lists?.achievementSets.filter((set) => !gatingIds.has(set.id)) ?? [];
  const all = gatingSets.flatMap((set) => set.achievements);
  // The Platinum stands for the release's trophy: the backend awards it, so it's neither ticked nor counted
  const platinum = all.find((a) => a.tier === "PLATINUM");
  const trophies = all.filter(notPlatinum);

  const total = trophies.length;
  const tiers: TierCount[] = (["GOLD", "SILVER", "BRONZE"] as const).map((tier) => ({
    tier,
    total: trophies.filter((a) => (a.tier ?? "BRONZE") === tier).length,
    earned: 0,
  }));
  const visibleTrophies = sortTrophies(trophies, sort);
  const hasDescriptions = lists?.achievementSets.some((set) => set.achievements.some((a) => a.description));

  const showPlatinum = Boolean(platinum) || total > 0;
  const cover = release?.coverUrl ?? game.coverUrl;
  const platinumArt = platinum?.iconUrl ?? cover;
  const platinumLine = total > 0 && "Earn every trophy";

  const tabs: FilterTab<Tab>[] = [
    { label: "Trophies", value: "trophies" },
    ...(game.editions.length > 1 ? [{ label: "Editions", value: "editions" as const, count: game.editions.length }] : []),
    ...(game.dlcs.length > 0 ? [{ label: "DLC", value: "dlc" as const, count: game.dlcs.length }] : []),
  ];
  const meta = [
    game.developer,
    game.firstReleaseDate && String(new Date(game.firstReleaseDate).getUTCFullYear()),
    [...new Set(releases.map((r) => r.platform.name))].join(", "),
  ].filter(Boolean);
  const details = [
    ["Platform", release?.platform.name],
    ["Publisher", game.publisher],
    ["Genre", game.genre],
  ].filter((row): row is [string, string] => Boolean(row[1]));

  const renderAchievement = (achievement: Achievement) => (
    <AchievementCard
      key={achievement.id}
      id={achievement.id}
      title={achievement.title}
      description={achievement.description}
      iconUrl={achievement.iconUrl}
      tier={achievement.tier}
      earnedPercent={achievement.earnedPercent}
      revealDescription={revealAll}
    />
  );

  return (
    <>
      <PageShell className="pb-7 pt-10">
        {/* The actions sit under the title, not beside it: three signed-in pickers would squeeze the title column */}
        <header className="grid grid-cols-[120px_1fr] gap-x-5 gap-y-5 md:grid-cols-[200px_1fr] md:grid-rows-[1fr_auto] md:gap-x-9">
          <div className="md:row-span-2">
            <CardCover src={cover} title={game.title} />
          </div>
          <div className="min-w-0 self-end">
            <h1 className="heading-display break-words text-[32px] sm:text-[50px]">{game.title}</h1>
            {meta.length > 0 && (
              <p className="mt-3.5 text-sm text-fg-2">
                {meta.map((part, index) => (
                  <span key={index}>
                    {index > 0 && <span className="px-2 text-fg-3">·</span>}
                    {part}
                  </span>
                ))}
              </p>
            )}
          </div>
          <div className="col-span-2 flex flex-wrap gap-2.5 md:col-span-1 md:col-start-2">
            {releases.length > 1 && release && (
              <Select value={release.id} onValueChange={(id) => id && onSelectRelease(id as string)}>
                <SelectTrigger aria-label="Release" className="w-auto max-w-full">
                  <SelectValue>{(id: string) => releaseLabel(releases.find((r) => r.id === id))}</SelectValue>
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false} align="start" className={pickerPopup}>
                  {game.editions.map((edition) => (
                    <SelectGroup key={edition.id}>
                      {game.editions.length > 1 && <SelectLabel>{edition.name}</SelectLabel>}
                      {edition.releases.map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {releaseLabel(r)}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </header>
      </PageShell>

      {total > 0 && (
        <PageShell>
          <div className="grid gap-5 border-b border-line pb-7 md:grid-cols-[200px_1fr] md:gap-9">
            <p className="text-sm text-fg-2">
              <strong className="heading-display block text-[34px] font-[560] tabular-nums text-fg">
                {total}
              </strong>
              trophies
            </p>
            <TierProgress tiers={tiers} showEarned={false} />
          </div>
        </PageShell>
      )}

      <PageShell className="grid gap-x-14 pb-20 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0">
          {game.description && (
            <ExpandableText text={game.description} maxLines={3} className="pt-6 text-[15px] text-fg-2" />
          )}

          {tabs.length > 1 && <FilterTabs tabs={tabs} value={tab} onChange={setTab} className="mt-2" />}

          {tab === "trophies" && (
            <>
              {listsFailed ? (
                <p className="py-6 text-sm text-fg-3">Couldn’t load the trophies. Try again in a moment.</p>
              ) : lists === undefined ? (
                <div className="pt-6">
                  <PageSkeleton variant="rows" header={false} count={6} label="Loading trophies" />
                </div>
              ) : total === 0 && extraSets.length === 0 ? (
                <EmptyState icon={<Star size={48} />} title="No trophies yet" className="py-16" />
              ) : (
                <>
                  <TrophyToolbar
                    showFilter={false}
                    filter={filter}
                    onFilterChange={setFilter}
                    showReveal={Boolean(hasDescriptions)}
                    revealAll={revealAll}
                    onRevealAllChange={setRevealAll}
                    sort={sort}
                    onSortChange={setSort}
                    // The API returns each list sorted by title; there's no stored list order
                    sortLabel="A to Z"
                  />
                  {total > 0 && (
                    <>
                      {visibleTrophies.length > 0 ? (
                        <TrophyGrid>{visibleTrophies.map(renderAchievement)}</TrophyGrid>
                      ) : (
                        <FilterEmpty filter={filter} />
                      )}
                    </>
                  )}
                  {extraSets.length > 0 && (
                    <div className="mt-10">
                      <h2 className="text-[15px] font-medium">Extra lists</h2>
                      <p className="mb-3 mt-0.5 text-sm text-fg-3">These don&apos;t count toward the Platinum.</p>
                      {extraSets.map((set) => (
                        <TrophySet
                          key={set.id}
                          title={set.title}
                          achievements={set.achievements}
                          filter={filter}
                          isSignedIn={false}
                          sort={sort}
                          renderAchievement={renderAchievement}
                        />
                      ))}
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {tab === "editions" && (
            <div className="flex flex-col divide-y divide-line">
              {game.editions.map((edition) => {
                const first = firstReleased(edition.releases);
                const date = first && releasedOn(first);
                return (
                  <div key={edition.id} className="flex items-center gap-4 py-3">
                    <Thumb src={first?.coverUrl} title={edition.name} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-medium">{edition.name}</p>
                      <p className="text-[13px] text-fg-3">
                        {edition.releases.map((r) => r.platform.name).join(", ")}
                      </p>
                      {edition.includedDlcs.length > 0 && (
                        <p className="text-[13px] text-fg-3">
                          Includes {edition.includedDlcs.map((dlc) => dlc.name).join(", ")}
                        </p>
                      )}
                    </div>
                    {date && <span className="shrink-0 text-sm tabular-nums text-fg-2">{formatReleaseDate(date)}</span>}
                  </div>
                );
              })}
            </div>
          )}

          {tab === "dlc" && (
            <div className="flex flex-col divide-y divide-line">
              {game.dlcs.map((dlc) => (
                <Link
                  key={dlc.id}
                  href={dlcHref(dlc.id)}
                  className={cn("group flex items-center gap-4 rounded-sm py-3", focusRing)}
                >
                  <Thumb src={dlc.coverUrl} title={dlc.name} />
                  <span className="min-w-0 flex-1 truncate text-[15px] font-medium decoration-line-strong underline-offset-4 group-hover:underline">
                    {dlc.name}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <aside className="min-w-0">
          {showPlatinum && (
            <section className="border-b border-line pb-6">
              <h2 className={blockLabel}>Platinum</h2>
              <div className="grid grid-cols-[96px_1fr] items-center gap-[18px]">
                <div className="size-24 rounded-md p-[3px] ring-1 ring-inset ring-platinum">
                  <AppImage
                    src={platinumArt}
                    alt=""
                    className="size-full rounded-sm object-cover"
                    fallback={
                      <span aria-hidden className="heading-display flex size-full items-center justify-center rounded-sm bg-surface text-3xl text-fg-3">
                        {game.title.trim().charAt(0).toUpperCase()}
                      </span>
                    }
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-start gap-1.5">
                    <p className="heading-display text-[24px] leading-tight">{platinum?.title ?? "Platinum"}</p>
                    {platinum?.description && (
                      <Popover.Root>
                        <Popover.Trigger
                          openOnHover
                          delay={100}
                          className={cn("mt-1 shrink-0 rounded-sm text-fg-3 hover:text-fg-2", focusRing)}
                          aria-label="About this trophy"
                        >
                          <Info size={16} />
                        </Popover.Trigger>
                        <Popover.Portal>
                          <Popover.Positioner side="top" sideOffset={8} className="z-50">
                            <Popover.Popup className="max-w-64 rounded-lg border border-line bg-surface p-3 text-sm text-fg-2 shadow-[0_12px_32px_rgba(0,0,0,0.5)]">
                              {platinum.description}
                            </Popover.Popup>
                          </Popover.Positioner>
                        </Popover.Portal>
                      </Popover.Root>
                    )}
                  </div>
                  {platinumLine && <p className="mt-1 text-sm text-fg-2">{platinumLine}</p>}
                </div>
              </div>
            </section>
          )}

          {details.length > 0 && <InfoBlock label="Details" rows={details} />}
        </aside>
      </PageShell>
    </>
  );
}
