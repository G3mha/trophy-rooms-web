"use client";

import { useState } from "react";
import { useQuery } from "@apollo/client";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { GET_CATALOG_PLATFORMS, GET_GAMES, GET_ME } from "@/graphql/queries";
import {
  GameCard,
  Button,
  EmptyState,
  CatalogFilterPanel,
  CatalogFilterRow,
  CatalogSearchField,
  CatalogSelectField,
  CatalogHero,
  PageShell,
  PageSkeleton, QueryState,
} from "@/components";
import { Gamepad2 } from "lucide-react";
import { coverGridClass } from "@/components/CardCover";
import type { GameCardProps } from "@/components/GameCard";

interface Platform {
  id: string;
  name: string;
  slug: string;
  hasReleases: boolean;
}

type GameNode = GameCardProps & { id: string };

// Curated games first - alphabetical puts ASCII-symbol titles on top
const DEFAULT_ORDER = "ACHIEVEMENT_COUNT_DESC";

export default function GamesPage() {
  const { isSignedIn } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [platformSlug, setPlatformSlug] = useState("");
  const [hasAchievements, setHasAchievements] = useState<"all" | "with" | "without">("all");
  // Empty until the user picks a sort, so a search keeps ranking by relevance
  const [orderBy, setOrderBy] = useState("");

  const { data: meData } = useQuery(GET_ME, {
    skip: !isSignedIn,
  });

  const { data: platformsData } = useQuery(GET_CATALOG_PLATFORMS);
  const platforms: Platform[] = (platformsData?.platforms ?? []).filter((platform: Platform) => platform.hasReleases);

  const { data, loading, error, fetchMore } = useQuery(GET_GAMES, {
    variables: {
      first: 24,
      search: searchQuery || undefined,
      platformSlug: platformSlug || undefined,
      hasAchievements: hasAchievements === "all" ? undefined : hasAchievements === "with",
      orderBy: orderBy || (searchQuery ? undefined : DEFAULT_ORDER),
    },
    // Keeps "Load more" busy while a page loads, so a double click can't fetch it twice
    notifyOnNetworkStatusChange: true,
  });

  const isAdmin =
    meData?.me?.role === "ADMIN" || meData?.me?.role === "TRUSTED";

  const games: GameNode[] | undefined = data?.games?.edges?.map(({ node }: { node: GameNode }) => node);
  const hasMore = data?.games?.pageInfo?.hasNextPage || false;
  const endCursor = data?.games?.pageInfo?.endCursor;
  const totalGames = data?.games?.totalCount || 0;
  const filtered = Boolean(searchQuery || platformSlug || hasAchievements !== "all");

  const clearFilters = () => {
    setSearchQuery("");
    setPlatformSlug("");
    setHasAchievements("all");
    setOrderBy("");
  };

  return (
    <PageShell className="py-10">
      <CatalogHero
        title="Games"
        titleMeta={data && (totalGames === 1 ? "1 game" : `${totalGames.toLocaleString("en-US")} games`)}
        action={isSignedIn && isAdmin ? <Button href="/admin/games?new" size="sm">Add game</Button> : undefined}
      />

      <CatalogFilterPanel
        clearLabel="Clear filters"
        showClear={filtered || orderBy !== ""}
        onClear={clearFilters}
      >
        <CatalogFilterRow>
          <CatalogSearchField
            placeholder="Search games..."
            aria-label="Search games"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <CatalogSelectField
            aria-label="Platform"
            value={platformSlug}
            onChange={(e) => setPlatformSlug(e.target.value)}
          >
            <option value="">All platforms</option>
            {platforms.map((platform) => (
              <option key={platform.id} value={platform.slug}>
                {platform.name}
              </option>
            ))}
          </CatalogSelectField>
          <CatalogSelectField
            aria-label="Trophies"
            value={hasAchievements}
            onChange={(e) =>
              setHasAchievements(e.target.value as "all" | "with" | "without")
            }
          >
            <option value="all">All</option>
            <option value="with">With trophies</option>
            <option value="without">Without trophies</option>
          </CatalogSelectField>
          <CatalogSelectField
            aria-label="Sort by"
            value={orderBy || (searchQuery ? "" : DEFAULT_ORDER)}
            onChange={(e) => setOrderBy(e.target.value)}
          >
            {searchQuery && !orderBy && <option value="">Best match</option>}
            <option value="TITLE_ASC">Title (A → Z)</option>
            <option value="TITLE_DESC">Title (Z → A)</option>
            <option value="CREATED_AT_DESC">Newest</option>
            <option value="CREATED_AT_ASC">Oldest</option>
            <option value="ACHIEVEMENT_COUNT_DESC">Most trophies</option>
            <option value="TROPHY_COUNT_DESC">Most Platinums</option>
          </CatalogSelectField>
        </CatalogFilterRow>
      </CatalogFilterPanel>

      <QueryState
        isLoading={loading && !games?.length}
        skeleton={<PageSkeleton variant="covers" label="Loading games" header={false} count={18} />}
        error={error}
        errorTitle="Couldn’t load the games catalog"
        errorAction={
          <Button onClick={() => window.location.reload()} variant="secondary">
            Try again
          </Button>
        }
        isEmpty={!loading && !games?.length}
        emptyState={
          <EmptyState
            icon={<Gamepad2 size={48} />}
            title={filtered ? "No games match your filters" : "No games yet"}
            description={filtered ? undefined : "Be the first to add a game to the library!"}
            action={
              filtered ? (
                <Button onClick={clearFilters} variant="secondary">
                  Clear filters
                </Button>
              ) : isSignedIn ? (
                <Button href="/admin/games?new">Add first game</Button>
              ) : (
                <Button href="/sign-up">Sign up to add games</Button>
              )
            }
          />
        }
      >
        <div className={coverGridClass}>
          {games?.map((game) => <GameCard key={game.id} {...game} />)}
        </div>

        {hasMore && (
          <div className="mt-10 flex justify-center">
            <Button
              onClick={() =>
                fetchMore({ variables: { after: endCursor } }).catch(() =>
                  toast.error("Couldn’t load more games. Try again in a moment.")
                )
              }
              variant="secondary"
              loading={loading}
            >
              Load more
            </Button>
          </div>
        )}
      </QueryState>
    </PageShell>
  );
}
