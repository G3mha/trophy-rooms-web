"use client";

import { useState } from "react";
import Link from "next/link";
import { Info, Pencil, Plus, Star } from "lucide-react";
import { Popover } from "@base-ui/react/popover";
import {
  AchievementCard,
  AppImage,
  Button,
  BuylistSelector,
  EmptyState,
  ExpandableText,
  FilterEmpty,
  FilterTabs,
  PageShell,
  PageSkeleton,
  RunStatusControl,
  TierProgress,
  TrophyGrid,
  TrophySet,
  TrophyToolbar,
  UserAvatar,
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
import { RUN_STATUS, type RunStatus } from "@/components/RunStatusControl";
import { PLAY_METHODS, RunDialog, type PlayMethod, type RunFields } from "@/components/RunDialog";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getDisplayName } from "@/lib/avatar-utils";
import { dlcHref, gameHref, productHref, userHref } from "@/lib/links";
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

interface GameLink {
  id: string;
  slug: string;
  title: string;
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
  // fromGame is a remake of, or based on, toGame; this game is one of the two
  relations: { id: string; kind: "REMAKE_OF" | "BASED_ON"; fromGame: GameLink; toGame: GameLink }[];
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
  // The viewer's trophy for the release, on whichever run holds it; null signed out
  myTrophy: { id: string; earnedAt: string; run: { id: string } | null } | null;
  gatingAchievementSets: { id: string }[];
  // The gating lists first
  achievementSets: { id: string; title: string; achievements: Achievement[] }[];
}

export interface Run {
  id: string;
  status: RunStatus;
  startedAt?: string | null;
  finishedAt?: string | null;
  release: { id: string; platform: Platform; edition: { name: string; game: { title: string } } };
  device?: Platform | null;
  method?: string | null;
  subscription?: string | null;
  copy?: { id: string } | null;
  notes?: string | null;
  achievements: { id: string; earnedAt?: string | null; achievement: { id: string } }[];
}

export interface Holder {
  id: string;
  earnedAt: string;
  user: { id: string; name?: string | null; avatarUrl?: string | null };
}

export interface Copy {
  id: string;
  product: {
    id: string;
    name: string;
    format?: string | null;
    region?: string | null;
    variant?: string | null;
    releases: { id: string }[];
  };
}

const releasedOn = (release: Release) => release.releaseDates[0]?.date;

// Ascending by code unit, missing values last. Not localeCompare: it sorts "~" before digits.
const ascending = (a?: string | null, b?: string | null) => {
  const [x, y] = [a ?? "~", b ?? "~"];
  return x < y ? -1 : x > y ? 1 : 0;
};

/** The release that came out first; undated ones go last. */
export const firstReleased = (releases: Release[]) =>
  [...releases].sort((a, b) => ascending(releasedOn(a), releasedOn(b)))[0];

/**
 * One release's runs, oldest first, so a run keeps its "Run N": by start date,
 * then by id, which cuid() orders by creation. Most runs have no start date.
 */
export const runsOf = <R extends { id: string; startedAt?: string | null; release: { id: string } }>(
  runs: R[],
  releaseId?: string
) =>
  runs
    .filter((run) => run.release.id === releaseId)
    .sort((a, b) => ascending(a.startedAt, b.startedAt) || ascending(a.id, b.id));

const FORMATS: Record<string, string> = {
  CARD: "Game card",
  CARTRIDGE: "Cartridge",
  DISC: "Disc",
  DIGITAL: "Digital",
  DOWNLOAD_CODE: "Download code",
};

const REGIONS: Record<string, string> = {
  NORTH_AMERICA: "North America",
  EUROPE: "Europe",
  JAPAN: "Japan",
  ASIA: "Asia",
  KOREA: "Korea",
  AUSTRALIA: "Australia",
  BRAZIL: "Brazil",
  WORLDWIDE: "Worldwide",
  OTHER: "Other region",
};

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

// A start date is a picked day, saved at 00:00 UTC like release dates, so read it in UTC
const startDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

const runLabel = (run: Run, number: number) =>
  [`Run ${number}`, run.startedAt && `started ${startDate(run.startedAt)}`, run.device?.name].filter(Boolean).join(" · ");

// trophyHolders stops at the API's page cap
const HOLDERS_CAP = 50;

const blockLabel = "pb-3.5 pt-5 text-xs font-semibold uppercase tracking-[0.1em] text-fg-3";
const focusRing = "focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg";
// As wide as its longest label, within the screen
const pickerPopup = "w-auto min-w-[var(--anchor-width)] max-w-[calc(100vw-2rem)]";
const rowLink = cn("rounded-sm decoration-line-strong underline-offset-4 hover:underline", focusRing);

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

function InfoBlock({ label, rows }: { label: string; rows: [string, React.ReactNode][] }) {
  return (
    <section className="border-b border-line pb-6">
      <h2 className={blockLabel}>{label}</h2>
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 text-sm">
        {rows.map(([term, value], index) => (
          <div key={index} className="contents">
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
  isSignedIn,
  runsFailed,
  runs,
  run,
  onSelectRun,
  onStartRun,
  onRunDeleted,
  onToggle,
  pending,
  holders,
  copies,
}: {
  game: GameDetailData;
  release?: Release;
  onSelectRelease: (releaseId: string) => void;
  // Undefined while the release's lists load
  lists?: ReleaseLists | null;
  listsFailed: boolean;
  isSignedIn: boolean;
  // Their runs didn't load, so the page can't tell which run a tick belongs to
  runsFailed: boolean;
  // The viewer's runs of the game, most recently updated first
  runs: Run[];
  // The run ticks go to; none until the viewer has a run of the release that isn't dropped
  run?: Run;
  onSelectRun: (runId: string) => void;
  // Starts a run of the selected release; resolves with its id, or undefined if it failed
  onStartRun: (fields: Partial<RunFields> & { status: RunStatus }) => Promise<string | undefined>;
  onRunDeleted: () => void;
  onToggle: (achievementId: string) => void;
  // Achievements whose tick is being saved
  pending: Set<string>;
  holders: Holder[];
  // The viewer's copies of products holding the release
  copies: Copy[];
}) {
  const [tab, setTab] = useState<Tab>("trophies");
  const [filter, setFilter] = useState<TrophyFilter>("all");
  const [revealAll, setRevealAll] = useState(false);
  const [sort, setSort] = useState<TrophySort>("tier");
  // The run the dialog edits, or "new" to start one
  const [dialogRun, setDialogRun] = useState<Run | "new">();

  const releases = game.editions.flatMap((edition) => edition.releases);
  const editionOf = new Map(game.editions.flatMap((edition) => edition.releases.map((r) => [r.id, edition.name])));
  const releaseLabel = (r?: Release) => (r ? `${r.platform.name} · ${editionOf.get(r.id)}` : "");

  // Without the viewer's runs a tick would start a second run, so the page shows no ticks at all
  const ticking = isSignedIn && !runsFailed;
  const earned = new Map(run?.achievements.map((tick) => [tick.achievement.id, tick.earnedAt]));
  const withTicks = (achievement: Achievement) => ({
    ...achievement,
    isCompleted: ticking ? earned.has(achievement.id) : undefined,
    earnedAt: earned.get(achievement.id),
  });
  const gatingIds = new Set(lists?.gatingAchievementSets.map((set) => set.id));
  const gatingSets = lists?.achievementSets.filter((set) => gatingIds.has(set.id)) ?? [];
  const extraSets = lists?.achievementSets.filter((set) => !gatingIds.has(set.id)) ?? [];
  const all = gatingSets.flatMap((set) => set.achievements).map(withTicks);
  // The Platinum stands for the release's trophy: the backend awards it, so it's neither ticked nor counted
  const platinum = all.find((a) => a.tier === "PLATINUM");
  const trophies = all.filter(notPlatinum);

  const total = trophies.length;
  const completed = trophies.filter((a) => a.isCompleted).length;
  const left = total - completed;
  const tiers: TierCount[] = (["GOLD", "SILVER", "BRONZE"] as const).map((tier) => {
    const inTier = trophies.filter((a) => (a.tier ?? "BRONZE") === tier);
    return { tier, total: inTier.length, earned: inTier.filter((a) => a.isCompleted).length };
  });
  const visibleTrophies = sortTrophies(trophies, sort).filter((a) => showsUnderFilter(filter, a));
  const hasDescriptions = lists?.achievementSets.some((set) => set.achievements.some((a) => a.description));

  const releaseRuns = runsOf(runs, release?.id);
  const myTrophy = lists?.myTrophy;
  // The trophy shows as this run's only when this run holds it
  const runHoldsTrophy = Boolean(run && myTrophy?.run?.id === run.id);
  const showPlatinum = Boolean(platinum) || total > 0;
  const cover = release?.coverUrl ?? game.coverUrl;
  const platinumArt = platinum?.iconUrl ?? cover;
  // The frame stays dark until the player has earned something toward it
  const platinumDim = ticking && completed === 0 && !runHoldsTrophy;
  const platinumLine = !ticking
    ? total > 0 && "Earn every trophy"
    : runHoldsTrophy
      ? `Earned ${shortDate(myTrophy!.earnedAt)}`
      : total > 0 && (left === 0 ? "All earned" : left === 1 ? "1 trophy to go" : `${left} trophies to go`);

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
  const related = game.relations.map((relation): [string, React.ReactNode] => {
    const isFrom = relation.fromGame.id === game.id;
    const other = isFrom ? relation.toGame : relation.fromGame;
    const term =
      relation.kind === "REMAKE_OF" ? (isFrom ? "Remake of" : "Remade as") : isFrom ? "Based on" : "Fan work";
    return [term, <Link key={relation.id} href={gameHref(other.slug)} className={rowLink}>{other.title}</Link>];
  });

  const renderAchievement = (achievement: ReturnType<typeof withTicks>) => (
    <AchievementCard
      key={achievement.id}
      id={achievement.id}
      title={achievement.title}
      description={achievement.description}
      iconUrl={achievement.iconUrl}
      tier={achievement.tier}
      isCompleted={achievement.isCompleted}
      earnedAt={achievement.earnedAt}
      earnedPercent={achievement.earnedPercent}
      revealDescription={revealAll}
      // The backend awards the Platinum, so an extra list shows it without a tick
      onToggle={ticking && achievement.tier !== "PLATINUM" ? onToggle : undefined}
      disabled={pending.has(achievement.id)}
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
            {ticking && release && (
              <RunStatusControl run={run} onStart={(status) => onStartRun({ status })} onDeleted={onRunDeleted} />
            )}
            {isSignedIn && release && <BuylistSelector releaseId={release.id} />}
          </div>
        </header>
      </PageShell>

      {total > 0 && (
        <PageShell>
          <div className="grid gap-5 border-b border-line pb-7 md:grid-cols-[200px_1fr] md:gap-9">
            <p className="text-sm text-fg-2">
              <strong className="heading-display block text-[34px] font-[560] tabular-nums text-fg">
                {ticking ? `${completed} / ${total}` : total}
              </strong>
              {ticking ? "trophies earned" : "trophies"}
            </p>
            <TierProgress tiers={tiers} showEarned={ticking} />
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
              {runsFailed && (
                <p className="pt-6 text-sm text-fg-3">Couldn’t load your runs, so ticking is off. Try again in a moment.</p>
              )}
              {ticking && releaseRuns.length > 1 && (
                <Select value={run?.id ?? null} onValueChange={(id) => id && onSelectRun(id as string)}>
                  <SelectTrigger aria-label="Run" className="mt-4 w-auto max-w-full">
                    <SelectValue placeholder="Pick a run">
                      {(id: string) => {
                        const index = releaseRuns.findIndex((r) => r.id === id);
                        return index < 0 ? "Pick a run" : runLabel(releaseRuns[index], index + 1);
                      }}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false} align="start" className={pickerPopup}>
                    {releaseRuns.map((r, index) => (
                      <SelectItem key={r.id} value={r.id}>
                        {runLabel(r, index + 1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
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
                    showFilter={ticking}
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
                      <h2 className="mb-3 text-[15px] font-medium">Extra lists</h2>
                      {extraSets.map((set) => (
                        <TrophySet
                          key={set.id}
                          title={set.title}
                          note="Doesn't count toward the trophy"
                          achievements={set.achievements.map(withTicks)}
                          filter={filter}
                          isSignedIn={ticking}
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
              {holders.length > 0 && (
                <div className="mt-5">
                  <p className="text-sm text-fg-2">
                    {holders.length >= HOLDERS_CAP ? `${HOLDERS_CAP}+` : holders.length}{" "}
                    {holders.length === 1 ? "holder" : "holders"}
                  </p>
                  <ul className="mt-2 flex flex-col gap-2 text-sm">
                    {holders.slice(0, 5).map((trophy) => (
                      <li key={trophy.id}>
                        <Link href={userHref(trophy.user.id)} className={cn("group flex items-center gap-2.5 rounded-sm", focusRing)}>
                          <UserAvatar
                            name={trophy.user.name}
                            userId={trophy.user.id}
                            avatarUrl={trophy.user.avatarUrl}
                            className="size-6 text-[10px]"
                          />
                          <span className="min-w-0 flex-1 truncate decoration-line-strong underline-offset-4 group-hover:underline">
                            {getDisplayName(trophy.user.name, trophy.user.id)}
                          </span>
                          <span className="shrink-0 tabular-nums text-fg-3">{shortDate(trophy.earnedAt)}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {ticking && release && (
            <section className="border-b border-line pb-6">
              <h2 className={blockLabel}>Your play</h2>
              {runs.length > 0 && (
                <ul className="mb-4 flex flex-col gap-4 text-sm">
                  {runs.map((r) => {
                    const ofRelease = runsOf(runs, r.release.id);
                    const number = ofRelease.length > 1 && `Run ${ofRelease.indexOf(r) + 1}`;
                    const name = [r.release.platform.name, r.release.edition.name, number].filter(Boolean).join(" · ");
                    // Only worth saying when it isn't the release's own platform, played natively
                    const elsewhere =
                      r.device && (r.device.id !== r.release.platform.id || r.method !== "NATIVE")
                        ? `on ${r.device.name}${r.method ? `, ${PLAY_METHODS[r.method as PlayMethod] ?? r.method}` : ""}`
                        : null;
                    // Only the selected release's trophy is loaded
                    const trophy = myTrophy?.run?.id === r.id && myTrophy.earnedAt;
                    return (
                      <li key={r.id} className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-fg">{name}</p>
                          <p className="text-fg-2">{[RUN_STATUS[r.status].label, elsewhere].filter(Boolean).join(" · ")}</p>
                          {trophy && <p className="text-fg-2">Trophy earned {shortDate(trophy)}</p>}
                        </div>
                        <Button variant="ghost" size="icon-sm" aria-label={`Edit ${name}`} onClick={() => setDialogRun(r)}>
                          <Pencil size={14} />
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )}
              <Button variant="secondary" size="sm" onClick={() => setDialogRun("new")}>
                <Plus size={16} />
                Start a run
              </Button>
            </section>
          )}

          {copies.length > 0 && (
            <section className="border-b border-line pb-6">
              <h2 className={blockLabel}>Your copies</h2>
              <ul className="flex flex-col gap-2.5 text-sm">
                {copies.map((copy) => (
                  <li key={copy.id}>
                    <Link href={productHref(copy.product.id)} className={cn(rowLink, "text-fg")}>
                      {copy.product.name}
                    </Link>
                    <p className="text-fg-3">
                      {[
                        copy.product.format && FORMATS[copy.product.format],
                        copy.product.region && REGIONS[copy.product.region],
                        copy.product.variant,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {details.length > 0 && <InfoBlock label="Details" rows={details} />}
          {related.length > 0 && <InfoBlock label="Related" rows={related} />}
        </aside>
      </PageShell>

      {dialogRun && release && (
        <RunDialog
          run={dialogRun === "new" ? undefined : dialogRun}
          releaseId={release.id}
          // The page's one shared start, so a tick meanwhile can't make a second run
          start={onStartRun}
          onDone={() => setDialogRun(undefined)}
          onDeleted={onRunDeleted}
        />
      )}
    </>
  );
}
