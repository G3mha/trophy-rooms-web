"use client";

import { use, useEffect } from "react";
import { useQuery } from "@apollo/client";
import { useAuth } from "@/lib/auth";
import { Gamepad2 } from "lucide-react";
import { useAdminMode } from "@/contexts/AdminModeContext";
import { GET_GAME, GET_ME } from "@/graphql/queries";
import { Button, EmptyState, PageShell, PageSkeleton, QueryState } from "@/components";
import { useTrophyTick } from "@/lib/use-trophy-tick";
import { GameDetail, gatingTrophies, type GameDetailData } from "./GameDetail";

export default function GameDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { isSignedIn } = useAuth();
  const { setCurrentEntity, clearEntity } = useAdminMode();

  const { data, loading, error, refetch } = useQuery(GET_GAME, {
    variables: { id },
  });

  const { data: meData } = useQuery(GET_ME, {
    skip: !isSignedIn,
  });

  const tick = useTrophyTick();

  const game: GameDetailData | undefined = data?.game;
  const me = meData?.me;

  // Register current entity for admin toolbar
  useEffect(() => {
    if (game) {
      setCurrentEntity({
        type: "game",
        id: game.id,
        title: game.title,
        platformId: game.platform?.id,
        platformName: game.platform?.name,
        gameFamilyId: game.gameFamilyId,
      });
    }
    return () => clearEntity();
  }, [game, setCurrentEntity, clearEntity]);

  const handleToggleAchievement = (achievementId: string) => {
    const achievement = game?.achievementSets
      .flatMap((set) => set.achievements)
      .find((a) => a.id === achievementId);
    if (!isSignedIn || !game || !achievement) return;

    const { trophies } = gatingTrophies(game);
    const completedCount = trophies.filter((a) => a.isCompleted).length;
    const isTrophyComplete = trophies.length > 0 && completedCount === trophies.length;
    // Finishing or breaking the list awards or takes the Platinum, which
    // changes the earned date and the holders, so only then refetch
    const changesPlatinum =
      trophies.some((a) => a.id === achievementId) &&
      (achievement.isCompleted ? isTrophyComplete : completedCount + 1 === trophies.length);
    tick(achievement, changesPlatinum ? () => refetch() : undefined);
  };

  return (
    <QueryState
      isLoading={loading}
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
      isEmpty={!loading && !game}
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
        <GameDetail game={game} isSignedIn={Boolean(isSignedIn)} myUserId={me?.id} onToggle={handleToggleAchievement} />
      )}
    </QueryState>
  );
}
