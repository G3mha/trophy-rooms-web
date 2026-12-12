"use client";

import { useMemo } from "react";
import { useQuery } from "@apollo/client";
import { useAuth } from "@/lib/auth";
import { GET_GAMES, GET_MY_TROPHIES, GET_POPULAR_GAMES, GET_RECENT_TROPHY_ACTIVITY } from "@/graphql/queries";
import { AppImage, Button, GlobalSearch, PageShell, PlatformIcon, Skeleton } from "@/components";
import { CoverWall, type WallCover } from "@/components/home/CoverWall";
import { PopularShelf, type PopularGame } from "@/components/home/PopularShelf";
import { RecentPlatinums, type RecentPlatinum } from "@/components/home/RecentPlatinums";
import { RotatingWord } from "@/components/home/RotatingWord";

interface GameNode {
  id: string;
  title: string;
  coverUrl?: string | null;
}

interface GameGroup {
  title: string;
  slug: string;
  coverUrl: string | null;
  gameIds: string[];
}

// The API returns one row per platform; the wall shows each title once
function groupGamesByTitle(games: GameNode[]): GameGroup[] {
  const groups = new Map<string, GameNode[]>();

  for (const game of games) {
    const key = game.title.trim().toLowerCase();
    const existing = groups.get(key) || [];
    existing.push(game);
    groups.set(key, existing);
  }

  return Array.from(groups.values()).map((gameList) => ({
    title: gameList[0].title,
    slug: encodeURIComponent(gameList[0].title.toLowerCase().replace(/\s+/g, "-")),
    coverUrl: gameList.find((game) => game.coverUrl)?.coverUrl ?? null,
    gameIds: gameList.map((game) => game.id),
  }));
}

const WALL_SIZE = 8;

// Every catalog platform, plus Steam, grouped by maker and in release order.
const HERO_PLATFORMS = [
  { slug: "ps1", name: "PlayStation" },
  { slug: "ps2", name: "PlayStation 2" },
  { slug: "ps3", name: "PlayStation 3" },
  { slug: "ps4", name: "PlayStation 4" },
  { slug: "ps5", name: "PlayStation 5" },
  { slug: "psp", name: "PlayStation Portable" },
  { slug: "vita", name: "PlayStation Vita" },
  { slug: "xbox", name: "Xbox" },
  { slug: "xbox-360", name: "Xbox 360" },
  { slug: "xbox-one", name: "Xbox One" },
  { slug: "xbox-series", name: "Xbox Series X|S" },
  { slug: "nes", name: "Nintendo Entertainment System" },
  { slug: "snes", name: "Super Nintendo Entertainment System" },
  { slug: "n64", name: "Nintendo 64" },
  { slug: "gamecube", name: "Nintendo GameCube" },
  { slug: "wii", name: "Wii" },
  { slug: "wii-u", name: "Wii U" },
  { slug: "switch", name: "Nintendo Switch" },
  { slug: "switch-2", name: "Nintendo Switch 2" },
  { slug: "game-boy", name: "Game Boy" },
  { slug: "game-boy-color", name: "Game Boy Color" },
  { slug: "gba", name: "Game Boy Advance" },
  { slug: "nds", name: "Nintendo DS" },
  { slug: "3ds", name: "Nintendo 3DS" },
  { slug: "master-system", name: "Sega Master System" },
  { slug: "genesis", name: "Sega Genesis" },
  { slug: "game-gear", name: "Sega Game Gear" },
  { slug: "saturn", name: "Sega Saturn" },
  { slug: "dreamcast", name: "Sega Dreamcast" },
  { slug: "atari-2600", name: "Atari 2600" },
  { slug: "atari-7800", name: "Atari 7800" },
  { slug: "turbografx-16", name: "TurboGrafx-16" },
  { slug: "neo-geo", name: "Neo Geo" },
  { slug: "analogue-pocket", name: "Analogue Pocket" },
  { slug: "mister", name: "MiSTer" },
  { slug: "pc", name: "PC (Windows)" },
  { slug: "steam", name: "Steam" },
  { slug: "steam-deck", name: "Steam Deck" },
  { slug: "macos", name: "macOS" },
  { slug: "linux", name: "Linux" },
  { slug: "ios", name: "iOS" },
  { slug: "android", name: "Android" },
];

export default function HomePage() {
  const { isSignedIn } = useAuth();
  const { data, loading } = useQuery(GET_GAMES, {
    variables: { first: 60, orderBy: "ACHIEVEMENT_COUNT_DESC" },
  });
  // shortcut: only the first 100 platinums mark covers; page through myTrophies if players pass that
  const { data: trophyData } = useQuery(GET_MY_TROPHIES, {
    variables: { first: 100 },
    skip: !isSignedIn,
  });
  const { data: activityData } = useQuery(GET_RECENT_TROPHY_ACTIVITY, { variables: { limit: 5 } });
  const { data: popularData } = useQuery(GET_POPULAR_GAMES, { variables: { limit: 6 } });

  const covers: WallCover[] = useMemo(() => {
    const platinumed = new Set<string>(
      trophyData?.myTrophies?.edges?.map((edge: { node: { game: { id: string } } }) => edge.node.game.id) ?? []
    );
    const games: GameNode[] = data?.games?.edges?.map(({ node }: { node: GameNode }) => node) ?? [];
    return groupGamesByTitle(games)
      .filter((group): group is GameGroup & { coverUrl: string } => Boolean(group.coverUrl))
      .slice(0, WALL_SIZE)
      .map((group) => ({
        href: `/games/title/${group.slug}`,
        title: group.title,
        coverUrl: group.coverUrl,
        platinumed: group.gameIds.some((id) => platinumed.has(id)),
      }));
  }, [data, trophyData]);

  const platinums: RecentPlatinum[] = activityData?.recentTrophyActivity ?? [];
  const popular: PopularGame[] = popularData?.popularGames ?? [];

  return (
    <>
      <PageShell className="grid items-center gap-16 pb-16 pt-[72px] lg:grid-cols-[1fr_520px]">
        <div className="@container">
          {/* "Every achievement" is 10.95em wide, so 9cqi keeps it on one line: three lines at any width */}
          <h1 className="heading-display text-[min(60px,9cqi)]">
            Every <RotatingWord />
            <br />
            you own, in one place.
          </h1>
          {/* 22px icons with gap-1 fit 22 per row in the 576px desktop column, so 43 icons make two near-even rows */}
          <div className="mt-5 flex flex-wrap items-center gap-1">
            {HERO_PLATFORMS.map(({ slug, name }) => (
              <PlatformIcon key={slug} slug={slug} name={name} className="size-[22px]" />
            ))}
            {/* RA's mark is a bare wordmark, so it gets a tile like the others */}
            <span
              className="grid size-[22px] place-items-center rounded-[6px] bg-surface ring-1 ring-white/[0.06]"
              title="RetroAchievements"
            >
              <AppImage src="/platforms/retroachievements.webp" alt="RetroAchievements" className="w-4" />
            </span>
          </div>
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
