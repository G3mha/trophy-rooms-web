"use client";

import { use, useEffect } from "react";
import { useQuery } from "@apollo/client";
import { Gamepad2 } from "lucide-react";
import { useAdminMode } from "@/contexts/AdminModeContext";
import { GET_GAME_PAGE, GET_RELEASE_LISTS } from "@/graphql/queries";
import { Button, EmptyState, PageShell, PageSkeleton, QueryState } from "@/components";
import { GameDetail, firstReleased, type GameDetailData, type ReleaseLists } from "./GameDetail";

export default function GamePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const { setCurrentEntity, clearEntity } = useAdminMode();

  const { data, loading, error } = useQuery<{ game: GameDetailData | null }>(GET_GAME_PAGE, { variables: { slug } });
  const game = data?.game ?? undefined;

  const releases = game?.editions.flatMap((edition) => edition.releases) ?? [];
  const release = firstReleased(releases);

  const { data: listsData, error: listsError } = useQuery<{ release: ReleaseLists | null }>(GET_RELEASE_LISTS, {
    variables: { id: release?.id },
    skip: !release,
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
      isLoading={loading && !data}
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
          lists={listsData?.release}
          listsFailed={Boolean(listsError)}
        />
      )}
    </QueryState>
  );
}
