"use client";

import { useState } from "react";
import { useQuery, useMutation } from "@apollo/client";
import { toast } from "sonner";
import { useAuth, RedirectToSignIn } from "@/lib/auth";
import Link from "next/link";
import {
  Library,
  BookMarked,
  Gamepad2,
  Pause,
  Trophy,
  XCircle,
  Trash2,
} from "lucide-react";
import { GET_MY_GAMES_BY_STATUS } from "@/graphql/queries";
import { CLEAR_GAME_STATUS } from "@/graphql/mutations";
import {
  PageShell,
  PageSkeleton,
  EmptyState,
  ErrorState,
  Button,
  FilterTabs,
  CatalogFilterPanel,
  CatalogHero,
  type FilterTab,
} from "@/components";
import {
  CardCover,
  cardActionClass,
  cardLinkClass,
  cardSubClass,
  cardTitleClass,
  coverGridClass,
} from "@/components/CardCover";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Button as ShadcnButton } from "@/components/ui/button";
import type { RunStatus as GameStatus } from "@/components/RunStatusControl";

interface UserGameItem {
  id: string;
  gameId: string;
  gameTitle: string;
  gameCoverUrl: string | null;
  platformName: string | null;
  status: GameStatus;
}

type FilterStatus = GameStatus | "ALL";

const STATUS_TABS: FilterTab<FilterStatus>[] = [
  { label: "All", icon: Library, value: "ALL" },
  { label: "Backlog", icon: BookMarked, value: "BACKLOG" },
  { label: "Playing", icon: Gamepad2, value: "PLAYING" },
  { label: "Paused", icon: Pause, value: "PAUSED" },
  { label: "Completed", icon: Trophy, value: "COMPLETED" },
  { label: "Dropped", icon: XCircle, value: "DROPPED" },
];

const getStatusLabel = (status: FilterStatus): string =>
  STATUS_TABS.find((t) => t.value === status)?.label ?? status;

export default function LibraryPage() {
  const { isSignedIn, isLoaded } = useAuth();
  const [activeFilter, setActiveFilter] = useState<FilterStatus>("ALL");
  const [gameToRemove, setGameToRemove] = useState<UserGameItem | null>(null);

  const { data, loading, error, refetch } = useQuery(GET_MY_GAMES_BY_STATUS, {
    skip: !isSignedIn,
  });

  const [clearGameStatus, { loading: removing }] = useMutation(
    CLEAR_GAME_STATUS,
    {
      onCompleted: () => {
        refetch();
        toast.success("Game removed from library.");
      },
      onError: (error) => toast.error(error.message || "Failed to remove game."),
    }
  );

  if (!isLoaded || (isSignedIn && loading)) {
    return (
      <PageShell className="py-10">
        <PageSkeleton variant="cards" label="Loading your library" />
      </PageShell>
    );
  }

  if (!isSignedIn) {
    return <RedirectToSignIn />;
  }

  const games: UserGameItem[] = data?.myGamesByStatus || [];
  const shown = activeFilter === "ALL" ? games : games.filter((g) => g.status === activeFilter);
  const tabs = STATUS_TABS.map((tab) =>
    tab.value === "ALL" ? tab : { ...tab, count: games.filter((g) => g.status === tab.value).length }
  );

  const handleRemove = async () => {
    if (!gameToRemove) return;
    await clearGameStatus({ variables: { gameId: gameToRemove.gameId } });
    setGameToRemove(null);
  };

  const EmptyIcon = STATUS_TABS.find((t) => t.value === activeFilter)?.icon ?? Library;

  return (
    <PageShell className="py-10">
      <CatalogHero
        title="My Library"
        titleMeta={error ? undefined : games.length === 1 ? "1 game" : `${games.length} games`}
      />

      <CatalogFilterPanel>
        <FilterTabs
          tabs={tabs}
          value={activeFilter}
          onChange={setActiveFilter}
          label="Status"
          className="w-full"
        />
      </CatalogFilterPanel>

      {error ? (
        <ErrorState
          title="Couldn’t load your library"
          action={
            <Button onClick={() => refetch()} variant="secondary">
              Try again
            </Button>
          }
        />
      ) : shown.length > 0 ? (
        <div className={coverGridClass}>
          {shown.map((item) => (
            <div key={item.id} className="min-w-0">
              <Link href={`/games/${item.gameId}`} className={cardLinkClass}>
                <CardCover src={item.gameCoverUrl} title={item.gameTitle} />
                <h3 className={cardTitleClass}>{item.gameTitle}</h3>
              </Link>
              <p className={cardSubClass}>
                {item.platformName
                  ? `${item.platformName} · ${getStatusLabel(item.status)}`
                  : getStatusLabel(item.status)}
              </p>
              <button
                type="button"
                className={`${cardActionClass} mt-1 -ml-1`}
                onClick={() => setGameToRemove(item)}
                disabled={removing}
                aria-label={`Remove ${item.gameTitle} from library`}
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<EmptyIcon size={48} />}
          title={
            activeFilter === "ALL"
              ? "Your library is empty"
              : `No ${getStatusLabel(activeFilter).toLowerCase()} games`
          }
          description={
            activeFilter === "ALL"
              ? "Browse games and add them to your library to track your gaming journey."
              : `You don't have any games marked as ${getStatusLabel(activeFilter).toLowerCase()}.`
          }
          action={
            activeFilter === "ALL" ? (
              <Button href="/games">Browse games</Button>
            ) : (
              <Button onClick={() => setActiveFilter("ALL")} variant="secondary">
                View all games
              </Button>
            )
          }
        />
      )}

      <Dialog open={!!gameToRemove} onOpenChange={(open) => !open && setGameToRemove(null)}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Remove from library?</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove <strong>{gameToRemove?.gameTitle}</strong> from your library? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<ShadcnButton variant="secondary" />}>
              Cancel
            </DialogClose>
            <ShadcnButton
              variant="destructive"
              onClick={handleRemove}
              disabled={removing}
            >
              {removing ? "Removing..." : "Remove"}
            </ShadcnButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageShell>
  );
}
