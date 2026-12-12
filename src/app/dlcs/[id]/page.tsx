"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@apollo/client";
import { Puzzle, Star } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useAdminMode } from "@/contexts/AdminModeContext";
import { GET_DLC_PAGE, GET_DLC_RELEASE, GET_GAME_RUNS } from "@/graphql/queries";
import {
  AchievementCard,
  Button,
  EmptyState,
  ExpandableText,
  PageShell,
  PageSkeleton,
  QueryState,
  SectionHeading,
  TrophySet,
  reportableId,
  TrophyToolbar,
  type TrophyFilter,
} from "@/components";
import { CardCover } from "@/components/CardCover";
import type { AchievementTier } from "@/components/AchievementCard";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RunPicker, pickerPopup } from "@/components/RunPicker";
import type { Release, Run } from "@/app/games/[slug]/GameDetail";
import { runsOf, selectedRelease } from "@/lib/runs";
import { dlcHref, gameHref } from "@/lib/links";
import { useRunTick } from "@/lib/use-run-tick";
import { useStartRun } from "@/lib/use-start-run";

interface Achievement {
  id: string;
  title: string;
  description?: string | null;
  iconUrl?: string | null;
  tier?: AchievementTier;
  earnedPercent: number | null;
}

type DlcRelease = Release & { edition: { name: string } };

interface DlcData {
  id: string;
  name: string;
  type: "DLC" | "EXPANSION" | "FREE_UPDATE";
  description?: string | null;
  coverUrl?: string | null;
  game: {
    id: string;
    slug: string;
    title: string;
    coverUrl?: string | null;
    editions: { id: string; isDefault?: boolean | null; releases: { id: string }[] }[];
  } | null;
  // Sold for it, in an Edition that includes it, or linked by a list the viewer can see
  releases: DlcRelease[];
  achievementSets: {
    id: string;
    title: string;
    type?: string | null;
    visibility?: string | null;
    createdByMe?: boolean | null;
    releases: { id: string }[];
    achievements: Achievement[];
  }[];
}

interface ReleaseTrophy {
  // The viewer's trophy for the release, on whichever run holds it; null signed out
  myTrophy: { id: string; earnedAt: string; run: { id: string } | null } | null;
  gatingAchievementSets: { id: string }[];
}

const TYPE_LABELS: Record<DlcData["type"], string> = { DLC: "DLC", EXPANSION: "Expansion", FREE_UPDATE: "Free update" };

const releaseLabel = (release?: DlcRelease) => (release ? `${release.platform.name} · ${release.edition.name}` : "");

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

export default function DlcPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const releaseParam = useSearchParams().get("release");
  const { isLoaded, isSignedIn } = useAuth();
  const signedIn = Boolean(isSignedIn);
  const { setCurrentEntity, clearEntity } = useAdminMode();
  const [pickedRunId, setPickedRunId] = useState<string>();
  const [filter, setFilter] = useState<TrophyFilter>("all");
  const [revealAll, setRevealAll] = useState(false);

  const { data, loading, error, refetch } = useQuery<{ dlc: DlcData | null }>(GET_DLC_PAGE, { variables: { id } });
  const dlc = data?.dlc ?? undefined;
  const game = dlc?.game ?? undefined;

  const { data: runsData, loading: runsLoading, error: runsError } = useQuery<{ myRuns: Run[] }>(GET_GAME_RUNS, {
    variables: { gameId: game?.id },
    skip: !signedIn || !game,
  });
  const runs = runsData?.myRuns ?? [];
  // The default release comes from the viewer's runs, so wait for them
  const viewerPending = !isLoaded || (signedIn && runsLoading && !runsData);

  const releases = dlc?.releases ?? [];
  // ?release= (the Game page passes its own), else the one of the run updated last, else the first one out
  const release = selectedRelease(releases, [releaseParam], runs, game?.editions);
  // The run picked, else the release's run updated last that isn't dropped
  const run =
    runs.find((r) => r.id === pickedRunId && r.release.id === release?.id) ??
    runs.find((r) => r.release.id === release?.id && r.status !== "DROPPED");

  const { data: trophyData, error: trophyError } = useQuery<{ release: ReleaseTrophy | null }>(GET_DLC_RELEASE, {
    variables: { id: release?.id },
    skip: !release || viewerPending,
  });
  // Undefined while the release's gating lists load; no release means nothing gates
  const gatingIds = !release
    ? new Set<string>()
    : trophyData && new Set(trophyData.release?.gatingAchievementSets.map((set) => set.id));
  const myTrophy = trophyData?.release?.myTrophy;

  const startRun = useStartRun(release, setPickedRunId);
  const { tick, pending } = useRunTick(run?.id);
  // Without the viewer's runs a tick would start a second run, so the page shows no ticks at all
  const ticking = signedIn && !runsError && Boolean(release);
  const earned = new Map(run?.achievements.map((t) => [t.achievement.id, t.earnedAt]));
  const toggle = async (achievementId: string) => {
    // The first tick starts a run
    const runId = run?.id ?? (await startRun({ status: "PLAYING" }));
    if (runId) await tick(achievementId, !earned.has(achievementId), runId);
  };

  useEffect(() => {
    if (dlc) setCurrentEntity({ type: "dlc", id: dlc.id, title: dlc.name });
    return () => clearEntity();
  }, [dlc, setCurrentEntity, clearEntity]);

  // A list ticks only in runs of a release it's linked to
  const sets = dlc?.achievementSets.filter((set) => !release || set.releases.some((r) => r.id === release.id)) ?? [];
  const hasDescriptions = sets.some((set) => set.achievements.some((a) => a.description));
  const releaseRuns = runsOf(runs, release?.id);
  const runHoldsTrophy = Boolean(run && myTrophy?.run?.id === run.id);

  const withTicks = (achievement: Achievement) => ({
    ...achievement,
    isCompleted: ticking ? earned.has(achievement.id) : undefined,
    earnedAt: earned.get(achievement.id),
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
      // The backend awards the Platinum, so it shows without a tick
      onToggle={ticking && achievement.tier !== "PLATINUM" ? toggle : undefined}
      disabled={pending.has(achievement.id)}
    />
  );

  return (
    <PageShell className="pb-20 pt-10">
      <QueryState
        isLoading={(loading && !data) || viewerPending}
        skeleton={<PageSkeleton variant="detail" label="Loading DLC" />}
        error={error}
        errorTitle="Couldn’t load this DLC"
        errorAction={
          <Button onClick={() => refetch()} variant="secondary">
            Try again
          </Button>
        }
        isEmpty={!dlc}
        emptyState={
          <EmptyState
            icon={<Puzzle size={48} />}
            title="DLC not found"
            description="This DLC doesn't exist or has been removed."
            action={<Button href="/games">Browse games</Button>}
          />
        }
      >
        {dlc && (
          <>
            <header className="grid grid-cols-[120px_1fr] gap-x-5 gap-y-5 md:grid-cols-[200px_1fr] md:grid-rows-[1fr_auto] md:gap-x-9">
              <div className="md:row-span-2">
                <CardCover src={dlc.coverUrl ?? game?.coverUrl} title={dlc.name} />
              </div>
              <div className="min-w-0 self-end">
                <h1 className="heading-display break-words text-[32px] sm:text-[40px]">{dlc.name}</h1>
                <p className="mt-3.5 text-sm text-fg-2">
                  {TYPE_LABELS[dlc.type]}
                  {game && (
                    <>
                      {" for "}
                      <Link
                        href={gameHref(game.slug, releaseParam ?? release?.id)}
                        className="rounded-sm text-fg decoration-line-strong underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                      >
                        {game.title}
                      </Link>
                    </>
                  )}
                </p>
              </div>
              {releases.length > 1 && release && (
                <div className="col-span-2 flex flex-wrap gap-2.5 md:col-span-1 md:col-start-2">
                  <Select
                    value={release.id}
                    onValueChange={(picked) => picked && router.replace(dlcHref(id, picked as string), { scroll: false })}
                  >
                    <SelectTrigger aria-label="Release" className="w-auto max-w-full">
                      <SelectValue>{(picked: string) => releaseLabel(releases.find((r) => r.id === picked))}</SelectValue>
                    </SelectTrigger>
                    <SelectContent alignItemWithTrigger={false} align="start" className={pickerPopup}>
                      {releases.map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {releaseLabel(r)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </header>

            {/* The same column as the Game page's, so trophy rows don't run the full width */}
            <div className="grid gap-x-14 lg:grid-cols-[1fr_300px]">
              <div className="min-w-0">
                {dlc.description && (
                  <ExpandableText text={dlc.description} maxLines={3} className="pt-6 text-[15px] text-fg-2" />
                )}

                <section aria-labelledby="dlc-trophies" className="mt-10">
                  <SectionHeading id="dlc-trophies" title="Trophies" />
                  {signedIn && runsError && (
                    <p className="pt-4 text-sm text-fg-3">Couldn’t load your runs, so ticking is off. Try again in a moment.</p>
                  )}
                  {ticking && releaseRuns.length > 1 && (
                    <RunPicker runs={releaseRuns} run={run} onSelect={setPickedRunId} className="mt-4" />
                  )}
                  {runHoldsTrophy && <p className="pt-4 text-sm text-fg-2">Trophy earned {shortDate(myTrophy!.earnedAt)}</p>}
                  {sets.length === 0 ? (
                    <EmptyState icon={<Star size={48} />} title="No trophies yet" className="py-16" />
                  ) : trophyError ? (
                    <p className="py-6 text-sm text-fg-3">Couldn’t load the trophies. Try again in a moment.</p>
                  ) : !gatingIds ? (
                    <div className="pt-6">
                      <PageSkeleton variant="rows" header={false} count={6} label="Loading trophies" />
                    </div>
                  ) : (
                    <>
                      <TrophyToolbar
                        showFilter={ticking}
                        filter={filter}
                        onFilterChange={setFilter}
                        showReveal={hasDescriptions}
                        revealAll={revealAll}
                        onRevealAllChange={setRevealAll}
                      />
                      {sets.map((set) => (
                        <TrophySet
                          key={set.id}
                          title={set.title}
                          // A DLC's list gates the trophy only on a release whose Edition includes the DLC
                          note={gatingIds.has(set.id) ? undefined : "Doesn't count toward the trophy"}
                          achievements={set.achievements.map(withTicks)}
                          filter={filter}
                          isSignedIn={ticking}
                          defaultOpen
                          renderAchievement={renderAchievement}
                          reportId={reportableId(set)}
                        />
                      ))}
                    </>
                  )}
                </section>
              </div>
            </div>
          </>
        )}
      </QueryState>
    </PageShell>
  );
}
