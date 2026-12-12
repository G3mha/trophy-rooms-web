"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "@apollo/client";
import { Layers, Plus, Trash2 } from "lucide-react";
import { GET_GAMES_ADMIN } from "@/graphql/admin_queries";
import { DELETE_GAME } from "@/graphql/admin_mutations";
import { AppImage, Button, CatalogHero, CatalogSearchField, EmptyState, PageSkeleton, QueryState } from "@/components";
import { AdminConfirmDialog, GameEditModal } from "@/components/admin";
import { useFocusAfterRemove } from "@/components/admin/admin-form-dialog";
import { useAdminParams } from "@/components/admin/game-picker";
import { GAME_TYPES } from "@/components/admin/labels";
import { catalogWrite } from "@/lib/mutation-utils";
import { GameEditor } from "./GameEditor";

interface GameRow {
  id: string;
  slug: string;
  title: string;
  type: string;
  coverUrl: string | null;
  releases: { id: string; platform: { id: string; name: string } }[];
}

interface GamesData {
  games: { edges: { node: GameRow }[]; pageInfo: { hasNextPage: boolean; endCursor: string | null }; totalCount: number };
}

// ?game=<id> opens one game's editor; ?new opens the add form
export default function AdminGamesPage() {
  const { params } = useAdminParams();
  const gameId = params.get("game");
  return gameId ? <GameEditor key={gameId} id={gameId} /> : <GameList />;
}

function GameList() {
  const { params, href, go } = useAdminParams();
  const [search, setSearch] = useState(params.get("search") ?? "");
  const [term, setTerm] = useState(search.trim());
  useEffect(() => {
    const timer = window.setTimeout(() => setTerm(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);
  const [adding, setAdding] = useState(params.has("new"));
  const [deleting, setDeleting] = useState<GameRow>();

  const { data, loading, error, refetch, fetchMore } = useQuery<GamesData>(GET_GAMES_ADMIN, {
    // A search ranks by relevance; browsing is A to Z
    variables: { search: term || undefined, orderBy: term ? undefined : "TITLE_ASC" },
    // Keeps "Load more" busy while a page loads, so a double click can't fetch it twice
    notifyOnNetworkStatusChange: true,
  });
  const games = data?.games.edges.map((edge) => edge.node) ?? [];
  const total = data?.games.totalCount ?? 0;
  const [deleteGame, { loading: removing }] = useMutation(DELETE_GAME);
  const focus = useFocusAfterRemove();
  // The game the add form just made: the form closes after saving, and closing then opens it
  const added = useRef<string>(undefined);

  const remove = async (game: GameRow) => {
    if (await catalogWrite(deleteGame({ variables: { id: game.id } }), `Deleted ${game.title}.`)) {
      focus.removed();
      setDeleting(undefined);
      refetch();
    }
  };

  return (
    <div>
      <CatalogHero
        title="Games"
        titleMeta={data && `${total.toLocaleString()} ${total === 1 ? "game" : "games"}`}
        action={
          <Button size="sm" onClick={() => setAdding(true)}>
            <Plus size={16} />
            Add game
          </Button>
        }
      />
      <div className="mb-6 flex">
        <CatalogSearchField
          aria-label="Search games"
          placeholder="Search by title..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      <div ref={focus.target} tabIndex={-1} className="outline-none">
        <QueryState
          isLoading={loading && !data}
          skeleton={<PageSkeleton variant="rows" label="Loading games" header={false} />}
          error={error}
          errorTitle="Couldn’t load the games"
          errorAction={
            <Button variant="secondary" onClick={() => refetch()}>
              Try again
            </Button>
          }
          isEmpty={games.length === 0}
          emptyState={
            <EmptyState
              icon={<Layers />}
              title={term ? "No games found" : "No games yet"}
              description={term ? `No games match "${term}".` : undefined}
            />
          }
        >
          <ul className="divide-y divide-line border-y border-line">
            {games.map((game) => {
              const platforms = [...new Set(game.releases.map((r) => r.platform.name))];
              return (
                <li key={game.id} className="flex items-center gap-3 py-3">
                  <div className="h-14 w-10 shrink-0 overflow-hidden rounded-sm bg-surface ring-1 ring-white/[0.06]">
                    {game.coverUrl && <AppImage src={game.coverUrl} alt="" className="size-full object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={href({ game: game.id, search: null, new: null })}
                      className="rounded-sm text-sm font-medium text-fg underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                    >
                      {game.title}
                    </Link>
                    <p className="truncate text-[13px] text-fg-3">
                      {[game.type !== "BASE_GAME" && GAME_TYPES[game.type], platforms.join(", ") || "No releases"]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <Button variant="ghost" size="icon-sm" aria-label={`Delete ${game.title}`} onClick={() => setDeleting(game)}>
                    <Trash2 size={16} />
                  </Button>
                </li>
              );
            })}
          </ul>
          {data?.games.pageInfo.hasNextPage && (
            <div className="mt-8 flex justify-center">
              <Button
                variant="secondary"
                loading={loading}
                onClick={() => fetchMore({ variables: { after: data.games.pageInfo.endCursor } })}
              >
                Load more
              </Button>
            </div>
          )}
        </QueryState>
      </div>

      <GameEditModal
        open={adding}
        onOpenChange={(open) => {
          setAdding(open);
          if (open) return;
          // Cancelling drops ?new, so a reload doesn't open the form again
          if (added.current) go({ game: added.current, search: null, new: null });
          else if (params.has("new")) go({ new: null }, true);
        }}
        onSuccess={(id) => {
          added.current = id;
        }}
      />
      {deleting && (
        <AdminConfirmDialog
          open
          onOpenChange={(open) => !open && setDeleting(undefined)}
          title={`Delete ${deleting.title}?`}
          description="Its editions, releases, DLC, trophy lists and relations go with it. The API refuses while players have runs, copies, trophies or other data on it."
          confirmLabel="Delete game"
          loading={removing}
          onConfirm={() => remove(deleting)}
          finalFocus={focus.finalFocus}
        />
      )}
    </div>
  );
}
