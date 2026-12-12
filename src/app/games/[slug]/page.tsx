"use client";

import { use, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@apollo/client";
import { Gamepad2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useAdminMode } from "@/contexts/AdminModeContext";
import { GET_GAME_HOLDERS, GET_GAME_PAGE, GET_GAME_RUNS, GET_MY_COPIES, GET_RELEASE_LISTS } from "@/graphql/queries";
import { Button, EmptyState, PageShell, PageSkeleton, QueryState } from "@/components";
import { gameHref } from "@/lib/links";
import { useRunTick } from "@/lib/use-run-tick";
import { useStartRun } from "@/lib/use-start-run";
import { selectedRelease } from "@/lib/runs";
import {
  GameDetail,
  type Copy,
  type GameDetailData,
  type Holder,
  type ReleaseLists,
  type Run,
} from "./GameDetail";

export default function GamePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const releaseParam = searchParams.get("release");
  const runParam = searchParams.get("run");
  const { isLoaded, isSignedIn } = useAuth();
  const signedIn = Boolean(isSignedIn);
  const { setCurrentEntity, clearEntity } = useAdminMode();
  const [pickedRunId, setPickedRunId] = useState<string>();
  // The release first shown stays for the visit, so runs changing order don't switch it
  const [pinned, setPinned] = useState<{ gameId: string; releaseId: string }>();

  const { data, loading, error } = useQuery<{ game: GameDetailData | null }>(GET_GAME_PAGE, { variables: { slug } });
  const game = data?.game ?? undefined;

  const { data: runsData, loading: runsLoading, error: runsError } = useQuery<{ myRuns: Run[] }>(GET_GAME_RUNS, {
    variables: { gameId: game?.id },
    skip: !signedIn || !game,
  });
  const runs = runsData?.myRuns ?? [];
  // The default release comes from the viewer's runs, so wait for them
  const viewerPending = !isLoaded || (signedIn && runsLoading && !runsData);

  const gameId = game?.id;
  const releases = game?.editions.flatMap((edition) => edition.releases) ?? [];
  const pinnedId = pinned?.gameId === gameId ? pinned?.releaseId : undefined;
  // ?release=, else the one shown first this visit, else the release of the run updated last, else the first one out
  const release = selectedRelease(releases, [releaseParam, pinnedId], runs, game?.editions);
  const releaseId = release?.id;
  // Only once the runs come from the server: cached ones can miss a run started elsewhere
  const runsSettled = isLoaded && !(signedIn && runsLoading);
  useEffect(() => {
    if (gameId && releaseId && runsSettled) {
      setPinned((current) => (current?.gameId === gameId ? current : { gameId, releaseId }));
    }
  }, [gameId, releaseId, runsSettled]);
  // The run picked in the switcher, else ?run= when it's of this release, else the release's run updated last that isn't dropped
  const run =
    runs.find((r) => r.id === pickedRunId && r.release.id === release?.id) ??
    runs.find((r) => r.id === runParam && r.release.id === release?.id) ??
    runs.find((r) => r.release.id === release?.id && r.status !== "DROPPED");

  const {
    data: listsData,
    error: listsError,
    refetch: refetchLists,
  } = useQuery<{ release: ReleaseLists | null }>(GET_RELEASE_LISTS, {
    variables: { id: release?.id },
    skip: !release || viewerPending,
  });
  const { data: holdersData, refetch: refetchHolders } = useQuery<{ game: { trophyHolders: Holder[] } | null }>(
    GET_GAME_HOLDERS,
    { variables: { slug } }
  );
  const { data: copiesData } = useQuery<{ myCollection: Copy[] | null }>(GET_MY_COPIES, { skip: !signedIn });
  const copies = (copiesData?.myCollection ?? []).filter((copy) =>
    copy.product.releases.some((r) => r.id === release?.id)
  );

  const startRun = useStartRun(release, setPickedRunId);

  const { tick, pending } = useRunTick(run?.id);
  const holderRunId = listsData?.release?.myTrophy?.run?.id ?? null;
  const toggle = async (achievementId: string) => {
    // The first tick starts a run
    const runId = run?.id ?? (await startRun({ status: "PLAYING" }));
    if (!runId) return;
    const earned = !run?.achievements.some((a) => a.achievement.id === achievementId);
    const trophy = await tick(achievementId, earned, runId);
    // The holders list doesn't see a trophy the tick added, moved or took
    if (trophy !== undefined && (trophy?.run?.id ?? null) !== holderRunId) refetchHolders();
  };

  // Register current entity for admin toolbar
  const platformId = release?.platform.id;
  const platformName = release?.platform.name;
  useEffect(() => {
    if (game) {
      setCurrentEntity({ type: "game", id: game.id, title: game.title, platformId, platformName, gameFamilyId: game.id });
    }
    return () => clearEntity();
  }, [game, platformId, platformName, setCurrentEntity, clearEntity]);

  return (
    <QueryState
      isLoading={(loading && !data) || viewerPending}
      skeleton={
        <PageShell className="py-10">
          <PageSkeleton variant="detail" label="Loading game" />
        </PageShell>
      }
      error={error}
      errorTitle="Couldn’t load this game"
      errorAction={
        <Button href="/games" variant="secondary">
          Back to Games
        </Button>
      }
      isEmpty={!game}
      emptyState={
        <EmptyState
          icon={<Gamepad2 size={48} />}
          title="Game not found"
          description="This game doesn't exist or has been removed."
          action={<Button href="/games">Back to Games</Button>}
        />
      }
    >
      {game && (
        <GameDetail
          game={game}
          release={release}
          onSelectRelease={(id) => router.replace(gameHref(slug, id), { scroll: false })}
          // No release means no lists to wait for
          lists={release ? listsData?.release : null}
          listsFailed={Boolean(listsError)}
          isSignedIn={signedIn}
          runsFailed={signedIn && Boolean(runsError)}
          runs={runs}
          run={run}
          onSelectRun={setPickedRunId}
          onStartRun={startRun}
          // Deleting the run that holds the trophy moves it to another run or takes it
          onRunDeleted={() => {
            refetchHolders();
            refetchLists();
          }}
          onToggle={toggle}
          pending={pending}
          holders={holdersData?.game?.trophyHolders ?? []}
          copies={copies}
        />
      )}
    </QueryState>
  );
}
