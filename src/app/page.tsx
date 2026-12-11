"use client";

import { useMemo } from "react";
import { useQuery } from "@apollo/client";
import { useAuth } from "@/lib/auth";
import { gameHref } from "@/lib/links";
import { GET_GAMES, GET_MY_TROPHY_GAMES, GET_POPULAR_GAMES, GET_RECENT_TROPHY_ACTIVITY } from "@/graphql/queries";
import { Button, GlobalSearch, PageShell, Skeleton } from "@/components";
import { CoverWall, type WallCover } from "@/components/home/CoverWall";
import { PopularShelf, type PopularGame } from "@/components/home/PopularShelf";
import { RecentPlatinums, type RecentPlatinum } from "@/components/home/RecentPlatinums";

interface GameNode {
  id: string;
  slug: string;
  title: string;
  coverUrl?: string | null;
}

const WALL_SIZE = 8;

export default function HomePage() {
  const { isSignedIn } = useAuth();
  // The catalog's first page, so /games opens from the same cache entry
  const { data, loading } = useQuery(GET_GAMES, {
    variables: { first: 24, orderBy: "ACHIEVEMENT_COUNT_DESC" },
  });
  // shortcut: only the first 100 platinums mark covers; page through myTrophies if players pass that
  const { data: trophyData } = useQuery(GET_MY_TROPHY_GAMES, {
    variables: { first: 100 },
    skip: !isSignedIn,
  });
  const { data: activityData } = useQuery(GET_RECENT_TROPHY_ACTIVITY, { variables: { limit: 5 } });
  const { data: popularData } = useQuery(GET_POPULAR_GAMES, { variables: { limit: 6 } });

  const covers: WallCover[] = useMemo(() => {
    const platinumed = new Set<string>(
      trophyData?.myTrophies?.edges?.map(
        (edge: { node: { release: { edition: { game: { id: string } } } } }) => edge.node.release.edition.game.id
      ) ?? []
    );
    const games: GameNode[] = data?.games?.edges?.map(({ node }: { node: GameNode }) => node) ?? [];
    return games
      .filter((game): game is GameNode & { coverUrl: string } => Boolean(game.coverUrl))
      .slice(0, WALL_SIZE)
      .map((game) => ({
        href: gameHref(game.slug),
        title: game.title,
        coverUrl: game.coverUrl,
        platinumed: platinumed.has(game.id),
      }));
  }, [data, trophyData]);

  const platinums: RecentPlatinum[] = activityData?.recentTrophyActivity ?? [];
  const popular: PopularGame[] = popularData?.popularGames ?? [];

  return (
    <>
      <PageShell className="grid items-center gap-16 pb-16 pt-[72px] lg:grid-cols-[1fr_520px]">
        <div>
          <h1 className="heading-display text-[36px] sm:text-[60px]">Every game you own, in one place.</h1>
          <p className="mt-5 text-sm text-fg-2">PlayStation · Xbox · Steam · Nintendo · RetroAchievements</p>
          <GlobalSearch className="mt-8" shortcut />
          <div className="mt-[18px] flex flex-wrap gap-2.5">
            <Button href="/games">Browse games</Button>
            {isSignedIn ? (
              <Button href="/library" variant="secondary">
                Your library
              </Button>
            ) : (
              <Button href="/sign-up" variant="secondary">
                Sign up
              </Button>
            )}
          </div>
        </div>
        {/* cache-and-network keeps loading true while cached covers show, so only skeleton when there are none */}
        {loading && covers.length === 0 ? (
          <div className="grid grid-cols-4 gap-3 md:pb-7" role="status" aria-label="Loading games">
            {Array.from({ length: WALL_SIZE }, (_, index) => (
              <Skeleton
                key={index}
                className={`aspect-[3/4] ${index % 2 === 1 ? "md:translate-y-7" : ""} ${index >= 4 ? "max-md:hidden" : ""}`}
              />
            ))}
          </div>
        ) : (
          covers.length > 0 && <CoverWall covers={covers} />
        )}
      </PageShell>

      {popular.length > 0 && (
        <PageShell className="pt-12">
          <PopularShelf games={popular} />
        </PageShell>
      )}

      {platinums.length > 0 && (
        <PageShell className="pb-6 pt-12">
          <RecentPlatinums items={platinums} />
        </PageShell>
      )}
    </>
  );
}
