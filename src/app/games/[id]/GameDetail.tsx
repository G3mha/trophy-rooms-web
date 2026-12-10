"use client";

import { useState } from "react";
import Link from "next/link";
import { Info, Star } from "lucide-react";
import { Popover } from "@base-ui/react/popover";
import {
  AchievementCard,
  AppImage,
  BuylistSelector,
  CollectionSelector,
  EmptyState,
  ExpandableText,
  FilterEmpty,
  FilterTabs,
  GameStatusSelector,
  PageShell,
  TierProgress,
  TrophyGrid,
  TrophySet,
  TrophyToolbar,
  notPlatinum,
  showsUnderFilter,
  sortTrophies,
  type FilterTab,
  type TierCount,
  type TrophyFilter,
  type TrophySort,
} from "@/components";
import { CardCover } from "@/components/CardCover";
import type { AchievementTier } from "@/components/AchievementCard";
import { getDisplayName } from "@/lib/avatar-utils";
import { cn, formatReleaseDate } from "@/lib/utils";

interface Achievement {
  id: string;
  title: string;
  description?: string | null;
  iconUrl?: string | null;
  tier?: AchievementTier;
  isCompleted?: boolean;
  earnedAt?: string | null;
  earnedPercent: number | null;
  achievementSetId: string;
}

interface AchievementSet {
  id: string;
  title: string;
  type: "OFFICIAL" | "COMPLETIONIST" | "CUSTOM";
  visibility: "PRIVATE" | "PUBLIC";
  countsTowardTrophy: boolean;
  createdByUserId?: string | null;
  achievements: Achievement[];
}

interface Platform {
  id: string;
  name: string;
  slug: string;
}

export interface GameDetailData {
  id: string;
  gameFamilyId: string;
  title: string;
  description?: string | null;
  coverUrl?: string | null;
  releaseDate?: string | null;
  developer?: string | null;
  publisher?: string | null;
  genre?: string | null;
  esrbRating?: string | null;
  platform?: Platform | null;
  achievementSets: AchievementSet[];
  dlcs: { id: string; name: string; effectiveCoverUrl?: string | null }[];
  trophies: { id: string; createdAt: string; user: { id: string; name?: string | null } }[];
  versions: {
    id: string;
    name: string;
    slug: string;
    coverUrl?: string | null;
    isDefault: boolean;
    digitalOnly: boolean;
    releaseDateFor?: string | null;
  }[];
  // Null for a game not yet moved into a family
  gameFamily?: { platforms: Platform[] } | null;
  // The signed-in player's copy. Null when signed out or not in their library.
  myCopy?: {
    platform?: Platform | null;
    isDigital?: boolean | null;
    // A calendar date at 00:00 UTC
    firstPlayedOn?: string | null;
    lastTrophyAt?: string | null;
  } | null;
}

// Sets that count towards the game's trophy, the rule the backend awards it
// by: official and completionist sets, plus custom sets their creator has
// published. A private custom set is a personal checklist, and a set flagged
// off restates another list.
function countsTowardTrophy(set: AchievementSet): boolean {
  return set.countsTowardTrophy && (set.type !== "CUSTOM" || set.visibility === "PUBLIC");
}

/** The lists that gate the Platinum, the Platinum itself, and the trophies that count toward it. */
export function gatingTrophies(game: GameDetailData) {
  const sets = game.achievementSets.filter(countsTowardTrophy);
  const all = sets.flatMap((set) => set.achievements);
  return {
    sets,
    // The Platinum is the trophy under the game's own name. The backend awards
    // it once everything else is done, so it is neither ticked nor counted.
    platinum: all.find((a) => a.tier === "PLATINUM"),
    trophies: all.filter(notPlatinum),
  };
}

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

const blockLabel = "pb-3.5 pt-5 text-xs font-semibold uppercase tracking-[0.1em] text-fg-3";
const focusRing = "focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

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

const earnedLine = (date?: string | null) => (date ? `Earned ${shortDate(date)}` : "Earned");

type Tab = "trophies" | "editions" | "dlc";

export function GameDetail({
  game,
  isSignedIn,
  myUserId,
  onToggle,
}: {
  game: GameDetailData;
  isSignedIn: boolean;
  myUserId?: string;
  onToggle: (achievementId: string) => void;
}) {
  const [tab, setTab] = useState<Tab>("trophies");
  const [filter, setFilter] = useState<TrophyFilter>("all");
  const [revealAll, setRevealAll] = useState(false);
  const [sort, setSort] = useState<TrophySort>("tier");

  const { platinum, trophies } = gatingTrophies(game);
  const extraSets = game.achievementSets.filter((set) => !countsTowardTrophy(set));
  const total = trophies.length;
  const completed = trophies.filter((a) => a.isCompleted).length;
  const left = total - completed;
  const myTrophy = game.trophies.find((trophy) => trophy.user.id === myUserId);
  const tiers: TierCount[] = (["GOLD", "SILVER", "BRONZE"] as const).map((tier) => {
    const inTier = trophies.filter((a) => (a.tier ?? "BRONZE") === tier);
    return { tier, total: inTier.length, earned: inTier.filter((a) => a.isCompleted).length };
  });
  const visibleTrophies = sortTrophies(trophies, sort).filter((a) => showsUnderFilter(filter, a));
  const hasDescriptions = game.achievementSets.some((set) => set.achievements.some((a) => a.description));
  const showPlatinum = Boolean(platinum) || total > 0;
  const platinumArt = platinum?.iconUrl ?? game.coverUrl;
  // The frame stays dark until the player has earned something toward it
  const platinumDim = isSignedIn && completed === 0;
  const platinumLine = !isSignedIn
    ? total > 0 && "Earn every trophy"
    : total > 0 && left === 0
      ? earnedLine(myTrophy?.createdAt ?? platinum?.earnedAt)
      : total > 0 && (left === 1 ? "1 trophy to go" : `${left} trophies to go`);

  const tabs: FilterTab<Tab>[] = [
    { label: "Trophies", value: "trophies" },
    ...(game.versions.length > 1 ? [{ label: "Editions", value: "editions" as const, count: game.versions.length }] : []),
    ...(game.dlcs.length > 0 ? [{ label: "DLC", value: "dlc" as const, count: game.dlcs.length }] : []),
  ];
  const meta = [
    game.developer,
    game.releaseDate && String(new Date(game.releaseDate).getUTCFullYear()),
    (game.gameFamily?.platforms ?? []).map((p) => p.name).join(", "),
  ].filter(Boolean);
  const details = [
    ["Platform", game.platform?.name],
    ["Released", game.releaseDate && formatReleaseDate(game.releaseDate)],
    ["Publisher", game.publisher],
    ["Genre", game.genre],
    ["Age rating", game.esrbRating],
  ].filter((row): row is [string, string] => Boolean(row[1]));
  const copy = isSignedIn ? game.myCopy : null;
  const copyRows = copy
    ? [
        // Details already names this release's platform; only say it again when they play elsewhere
        ["Platform", copy.platform?.id !== game.platform?.id ? copy.platform?.name : null],
        ["Format", copy.isDigital == null ? null : copy.isDigital ? "Digital" : "Physical"],
        [
          "First played",
          copy.firstPlayedOn &&
            new Date(copy.firstPlayedOn).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }),
        ],
        ["Last trophy", copy.lastTrophyAt && shortDate(copy.lastTrophyAt)],
      ].filter((row): row is [string, string] => Boolean(row[1]))
    : [];

  const renderAchievement = (achievement: Achievement) => (
    <AchievementCard
      key={achievement.id}
      id={achievement.id}
      title={achievement.title}
      description={achievement.description}
      iconUrl={achievement.iconUrl}
      tier={achievement.tier}
      isCompleted={isSignedIn ? achievement.isCompleted : undefined}
      earnedAt={isSignedIn ? achievement.earnedAt : undefined}
      earnedPercent={achievement.earnedPercent}
      revealDescription={revealAll}
      // The backend awards the Platinum, so an extra list shows it without a tick
      onToggle={isSignedIn && achievement.tier !== "PLATINUM" ? onToggle : undefined}
    />
  );

  return (
    <>
      <PageShell className="pb-7 pt-10">
        {/* The actions sit under the title, not beside it: three signed-in pickers would squeeze the title column */}
        <header className="grid grid-cols-[120px_1fr] gap-x-5 gap-y-5 md:grid-cols-[200px_1fr] md:grid-rows-[1fr_auto] md:gap-x-9">
          <div className="md:row-span-2">
            <CardCover src={game.coverUrl} title={game.title} />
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
            <GameStatusSelector gameId={game.id} />
            <BuylistSelector gameId={game.id} />
            <CollectionSelector game={{ id: game.id, title: game.title, coverUrl: game.coverUrl }} />
          </div>
        </header>
      </PageShell>

      {total > 0 && (
        <PageShell>
          <div className="grid gap-5 border-b border-line pb-7 md:grid-cols-[200px_1fr] md:gap-9">
            <p className="text-sm text-fg-2">
              <strong className="heading-display block text-[34px] font-[560] tabular-nums text-fg">
                {isSignedIn ? `${completed} / ${total}` : total}
              </strong>
              {isSignedIn ? "trophies earned" : "trophies"}
            </p>
            <TierProgress tiers={tiers} showEarned={isSignedIn} />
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
              {total === 0 && extraSets.length === 0 ? (
                <EmptyState icon={<Star size={48} />} title="No trophies yet" className="py-16" />
              ) : (
                <>
                  <TrophyToolbar
                    showFilter={isSignedIn}
                    filter={filter}
                    onFilterChange={setFilter}
                    showReveal={hasDescriptions}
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
                          isSignedIn={isSignedIn}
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
              {game.versions.map((version) => (
                <div key={version.id} className="flex items-center gap-4 py-3">
                  <Thumb src={version.coverUrl} title={version.name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-medium">{version.name}</p>
                    {version.digitalOnly && <p className="text-[13px] text-fg-3">Digital only</p>}
                  </div>
                  {version.releaseDateFor && (
                    <span className="shrink-0 text-sm tabular-nums text-fg-2">
                      {formatReleaseDate(version.releaseDateFor)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}

          {tab === "dlc" && (
            <div className="flex flex-col divide-y divide-line">
              {game.dlcs.map((dlc) => (
                <Link
                  key={dlc.id}
                  href={`/dlcs/${dlc.id}`}
                  className={cn("group flex items-center gap-4 rounded-sm py-3", focusRing)}
                >
                  <Thumb src={dlc.effectiveCoverUrl} title={dlc.name} />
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
                    className={cn("size-full rounded-sm object-cover", platinumDim && "grayscale brightness-[0.6]")}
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
              {game.trophies.length > 0 && (
                <div className="mt-5">
                  <p className="text-sm text-fg-2">
                    {game.trophies.length} {game.trophies.length === 1 ? "holder" : "holders"}
                  </p>
                  <ul className="mt-2 flex flex-col gap-1.5 text-sm">
                    {game.trophies.slice(0, 5).map((trophy) => (
                      <li key={trophy.id} className="flex justify-between gap-3">
                        <span className="truncate">{getDisplayName(trophy.user.name, trophy.user.id)}</span>
                        <span className="shrink-0 tabular-nums text-fg-3">{shortDate(trophy.createdAt)}</span>
                      </li>
                    ))}
                  </ul>
                  {game.trophies.length > 5 && (
                    <p className="mt-1.5 text-sm text-fg-3">and {game.trophies.length - 5} more</p>
                  )}
                </div>
              )}
            </section>
          )}

          {copyRows.length > 0 && <InfoBlock label="Your copy" rows={copyRows} />}
          {details.length > 0 && <InfoBlock label="Details" rows={details} />}
        </aside>
      </PageShell>
    </>
  );
}
