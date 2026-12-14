"use client";

import { useRef, useState } from "react";
import { useQuery } from "@apollo/client";
import { useAuth, RedirectToSignIn } from "@/lib/auth";
import { Library, Pencil } from "lucide-react";
import { GET_MY_RUNS } from "@/graphql/queries";
import {
  PageShell,
  PageSkeleton,
  EmptyState,
  ErrorState,
  Button,
  FilterTabs,
  CatalogFilterPanel,
  CatalogHero,
  GameProgressCard,
  PlatformIcon,
  PlatformIcons,
  type FilterTab,
} from "@/components";
import { cardActionClass, coverGridClass } from "@/components/CardCover";
import { RUN_STATUS, type RunStatus } from "@/components/RunStatusControl";
import { RunDialog, playedElsewhere, type DialogRun } from "@/components/RunDialog";
import { runsOf } from "@/lib/runs";
import { gameHref } from "@/lib/links";

type Platform = { id: string; slug: string; name: string };

interface LibraryRun extends DialogRun {
  startedAt?: string | null;
  progress: { ticked: number; total: number };
  device?: Platform | null;
  release: DialogRun["release"] & {
    coverUrl: string | null;
    platform: Platform;
    edition: { name: string; game: { slug: string; title: string; coverUrl: string | null } };
  };
}

const STATUSES: RunStatus[] = ["PLAYING", "BACKLOG", "PAUSED", "COMPLETED", "DROPPED"];

export default function LibraryPage() {
  const { isSignedIn, isLoaded } = useAuth();
  const [status, setStatus] = useState<RunStatus>("PLAYING");
  const [editing, setEditing] = useState<LibraryRun>();
  // Where focus goes after a delete takes the card it came from: the next card, else this region
  const resultsRef = useRef<HTMLDivElement>(null);

  const { data, loading, error, refetch } = useQuery<{ myRuns: LibraryRun[] }>(GET_MY_RUNS, {
    skip: !isSignedIn,
    // So "Try again" shows the skeleton while it retries
    notifyOnNetworkStatusChange: true,
  });

  if (!isLoaded || (isSignedIn && loading && !data)) {
    return (
      <PageShell className="py-10">
        <PageSkeleton variant="cards" label="Loading your library" />
      </PageShell>
    );
  }

  if (!isSignedIn) {
    return <RedirectToSignIn />;
  }

  // A release can show twice: each run is one playthrough
  const runs = data?.myRuns ?? [];
  const shown = runs.filter((run) => run.status === status);
  const tabs: FilterTab<RunStatus>[] = STATUSES.map((value) => ({
    value,
    label: RUN_STATUS[value].label,
    icon: RUN_STATUS[value].icon,
    count: runs.filter((run) => run.status === value).length,
  }));
  const { label, icon: StatusIcon } = RUN_STATUS[status];

  return (
    <PageShell className="py-10">
      <CatalogHero
        title="My library"
        titleMeta={error ? undefined : runs.length === 1 ? "1 run" : `${runs.length} runs`}
        divider={Boolean(error)}
        action={
          <Button href="/account#connected-accounts" variant="secondary" size="sm">
            Sync games
          </Button>
        }
      />

      {/* Without the runs, every count would read 0 */}
      {!error && (
        <CatalogFilterPanel>
          <FilterTabs tabs={tabs} value={status} onChange={setStatus} label="Status" className="w-full" />
        </CatalogFilterPanel>
      )}

      <div ref={resultsRef} tabIndex={-1} className="outline-none">
        {error ? (
          <ErrorState
            title="Couldn’t load your library"
            action={
              <Button onClick={() => refetch()} variant="secondary">
                Try again
              </Button>
            }
          />
        ) : runs.length === 0 ? (
          <EmptyState
            icon={<Library size={48} />}
            title="Your library is empty"
            description="Add games from the catalog, or sync them from Steam, Xbox, PlayStation or RetroAchievements."
            action={
              <div className="flex flex-wrap justify-center gap-3">
                <Button href="/games">Browse games</Button>
                <Button href="/account#connected-accounts" variant="secondary">
                  Sync games
                </Button>
              </div>
            }
          />
        ) : shown.length === 0 ? (
          <EmptyState icon={<StatusIcon size={48} />} title={`No ${label.toLowerCase()} runs`} />
        ) : (
          <div className={coverGridClass}>
            {shown.map((run) => {
              const game = run.release.edition.game;
              const ofRelease = runsOf(runs, run.release.id);
              const number = ofRelease.length > 1 ? `Run ${ofRelease.indexOf(run) + 1}` : null;
              const where = [run.release.platform.name, number].filter(Boolean).join(" · ");
              const elsewhere = playedElsewhere(run);
              return (
                <div key={run.id} className="min-w-0">
                  <GameProgressCard
                    href={gameHref(game.slug, run.release.id, run.id)}
                    gameTitle={game.title}
                    gameCoverUrl={run.release.coverUrl ?? game.coverUrl}
                    lines={[
                      <>
                        <PlatformIcons platforms={[run.release.platform]} />
                        {number}
                      </>,
                      elsewhere && (
                        <>
                          on{" "}
                          <PlatformIcon
                            slug={elsewhere.device.slug}
                            name={elsewhere.device.name}
                            className="inline-block size-4 align-middle"
                            fallback={elsewhere.device.name}
                          />
                          {elsewhere.method && `, ${elsewhere.method}`}
                        </>
                      ),
                    ]}
                    earnedCount={run.progress.ticked}
                    totalCount={run.progress.total}
                    percentComplete={run.progress.total ? run.progress.ticked / run.progress.total : 0}
                    hasTrophy={false}
                  />
                  <button
                    type="button"
                    className={`${cardActionClass} mt-1 -ml-1`}
                    onClick={() => setEditing(run)}
                    aria-label={`Edit ${game.title}, ${where}`}
                  >
                    <Pencil size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {editing && <RunDialog run={editing} onDone={() => setEditing(undefined)} focusAfterDelete={resultsRef} />}
    </PageShell>
  );
}
