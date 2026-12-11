"use client";

import { use, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@apollo/client";
import { Gamepad2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useAdminMode } from "@/contexts/AdminModeContext";
import { GET_GAME_PAGE, GET_GAME_RUNS, GET_RELEASE_LISTS } from "@/graphql/queries";
import { Button, EmptyState, PageShell, PageSkeleton, QueryState } from "@/components";
import { gameHref } from "@/lib/links";
import { GameDetail, firstReleased, type GameDetailData, type ReleaseLists } from "./GameDetail";

export default function GamePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const router = useRouter();
  const releaseParam = useSearchParams().get("release");
  const { isLoaded, isSignedIn } = useAuth();
  const signedIn = Boolean(isSignedIn);
  const { setCurrentEntity, clearEntity } = useAdminMode();
  // The release first shown stays for the visit, so runs changing order don't switch it
  const [pinned, setPinned] = useState<{ gameId: string; releaseId: string }>();

  const { data, loading, error } = useQuery<{ game: GameDetailData | null }>(GET_GAME_PAGE, { variables: { slug } });
  const game = data?.game ?? undefined;

  const { data: runsData, loading: runsLoading } = useQuery<{ myRuns: { release: { id: string } }[] }>(GET_GAME_RUNS, {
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
  const release =
    releases.find((r) => r.id === releaseParam) ??
    releases.find((r) => r.id === pinnedId) ??
    releases.find((r) => r.id === runs[0]?.release.id) ??
    firstReleased(releases);
  const releaseId = release?.id;
  useEffect(() => {
    if (gameId && releaseId && !viewerPending) {
      setPinned((current) => (current?.gameId === gameId ? current : { gameId, releaseId }));
    }
  }, [gameId, releaseId, viewerPending]);

  const { data: listsData, error: listsError } = useQuery<{ release: ReleaseLists | null }>(GET_RELEASE_LISTS, {
    variables: { id: release?.id },
    skip: !release || viewerPending,
  });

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
          lists={listsData?.release}
          listsFailed={Boolean(listsError)}
        />
      )}
    </QueryState>
  );
}
